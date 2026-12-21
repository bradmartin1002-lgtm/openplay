import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { promisify } from 'node:util';
import express from 'express';
import { MongoClient } from 'mongodb';

const scryptAsync = promisify(crypto.scrypt);

const SESSION_COOKIE = 'openplay_session';
const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;
const MAX_FAVORITES = 100;
const USERNAME_PATTERN = /^[a-zA-Z0-9][a-zA-Z0-9_.-]{2,19}$/;
const SPORT_KEYS = new Set([
  'soccer',
  'football',
  'basketball',
  'hockey',
  'baseball',
  'tennis',
  'golf',
  'mma',
  'racing',
]);
const SCRYPT = { N: 16384, r: 8, p: 1, keylen: 64 };

export class AuthError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

class DuplicateUserError extends Error {}

// ---------------------------------------------------------------------------
// Password hashing. Passwords are never stored in plain text.
// ---------------------------------------------------------------------------
async function hashPassword(password) {
  const salt = crypto.randomBytes(16);
  const derived = await scryptAsync(password, salt, SCRYPT.keylen, {
    N: SCRYPT.N,
    r: SCRYPT.r,
    p: SCRYPT.p,
  });
  return `scrypt$${SCRYPT.N}$${SCRYPT.r}$${SCRYPT.p}$${salt.toString('base64url')}$${derived.toString('base64url')}`;
}

async function verifyPassword(password, stored) {
  try {
    const parts = String(stored || '').split('$');
    if (parts.length !== 6 || parts[0] !== 'scrypt') return false;
    const [, n, r, p, saltB64, hashB64] = parts;
    const expected = Buffer.from(hashB64, 'base64url');
    const derived = await scryptAsync(password, Buffer.from(saltB64, 'base64url'), expected.length, {
      N: Number(n),
      r: Number(r),
      p: Number(p),
    });
    return derived.length === expected.length && crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

// Used when a username does not exist so response time does not reveal that.
const dummyHashPromise = hashPassword(crypto.randomBytes(18).toString('base64url'));

function hashToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

function validateCredentials(usernameRaw, passwordRaw, creating) {
  const username = typeof usernameRaw === 'string' ? usernameRaw.trim() : '';
  const password = typeof passwordRaw === 'string' ? passwordRaw : '';
  if (!USERNAME_PATTERN.test(username)) {
    throw new AuthError(
      400,
      'Username must be 3–20 characters. Use letters, numbers, dots, dashes or underscores.',
    );
  }
  if (creating) {
    if (password.length < 8) throw new AuthError(400, 'Password must be at least 8 characters.');
    if (password.length > 128) throw new AuthError(400, 'Password must be 128 characters or less.');
  } else if (!password || password.length > 128) {
    throw new AuthError(400, 'Enter your username and password.');
  }
  return { username, usernameLower: username.toLowerCase(), password };
}

// ---------------------------------------------------------------------------
// Favorites are cleaned on the server before they are stored.
// ---------------------------------------------------------------------------
function slugify(value) {
  return value
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function cleanText(value, max) {
  return typeof value === 'string' ? value.trim().slice(0, max) : '';
}

function cleanFavorites(value) {
  if (!Array.isArray(value)) throw new AuthError(400, 'Favorites must be a list.');
  if (value.length > MAX_FAVORITES) throw new AuthError(400, 'You can save up to 100 favorite teams.');
  const list = [];
  const seen = new Set();
  for (const raw of value) {
    if (!raw || typeof raw !== 'object') continue;
    const name = cleanText(raw.name, 80);
    const sport = cleanText(raw.sport, 20);
    if (!name || !SPORT_KEYS.has(sport)) continue;
    const id = `${sport}:${slugify(name)}`;
    if (!id || seen.has(id)) continue;
    seen.add(id);
    const logoRaw = typeof raw.logo === 'string' ? raw.logo.trim() : '';
    const colorRaw = typeof raw.color === 'string' ? raw.color.trim() : '';
    list.push({
      id,
      name,
      shortName: cleanText(raw.shortName, 60) || name,
      abbr: cleanText(raw.abbr, 8).toUpperCase(),
      sport,
      logo: /^https?:\/\/[^\s]+$/i.test(logoRaw) && logoRaw.length <= 500 ? logoRaw : null,
      color: /^[0-9a-f]{6}$/i.test(colorRaw) ? colorRaw.toLowerCase() : null,
      league: cleanText(raw.league, 60),
    });
  }
  return list;
}

function toIso(value, fallback) {
  if (typeof value === 'string' && value) return value;
  if (value instanceof Date && !Number.isNaN(value.getTime())) return value.toISOString();
  return fallback || new Date().toISOString();
}

function publicUser(doc) {
  return {
    username: doc.username,
    favorites: Array.isArray(doc.favorites) ? doc.favorites : [],
    createdAt: toIso(doc.createdAt),
    updatedAt: toIso(doc.updatedAt, toIso(doc.createdAt)),
  };
}

// ---------------------------------------------------------------------------
// Account stores
// ---------------------------------------------------------------------------
class FileStore {
  constructor(file) {
    this.file = file;
    this.data = { users: Object.create(null), sessions: Object.create(null) };
    this.writeQueue = Promise.resolve();
    this.ready = this.load();
    this.label = `local file ${file}`;
  }

  async load() {
    try {
      await fs.mkdir(path.dirname(this.file), { recursive: true, mode: 0o700 });
      const raw = await fs.readFile(this.file, 'utf8');
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        this.data.users = Object.assign(Object.create(null), parsed.users || {});
        this.data.sessions = Object.assign(Object.create(null), parsed.sessions || {});
      }
    } catch (error) {
      if (error?.code !== 'ENOENT') {
        console.warn('[auth] Could not read the local account file:', error?.message || error);
      }
    }
    this.prune();
  }

  prune() {
    const now = Date.now();
    for (const [key, session] of Object.entries(this.data.sessions)) {
      if (!session || new Date(session.expiresAt).getTime() <= now) delete this.data.sessions[key];
    }
  }

  persist() {
    const payload = JSON.stringify(this.data);
    this.writeQueue = this.writeQueue
      .then(async () => {
        await fs.mkdir(path.dirname(this.file), { recursive: true, mode: 0o700 });
        const temp = `${this.file}.${process.pid}.tmp`;
        await fs.writeFile(temp, payload, { mode: 0o600 });
        await fs.rename(temp, this.file);
      })
      .catch((error) => {
        console.warn('[auth] Could not save the local account file:', error?.message || error);
      });
    return this.writeQueue;
  }

  async getUser(usernameLower) {
    await this.ready;
    const user = this.data.users[usernameLower];
    if (!user) return null;
    return { ...user, favorites: Array.isArray(user.favorites) ? [...user.favorites] : [] };
  }

  async createUser(user) {
    await this.ready;
    if (this.data.users[user._id]) throw new DuplicateUserError();
    this.data.users[user._id] = {
      ...user,
      favorites: Array.isArray(user.favorites) ? [...user.favorites] : [],
    };
    await this.persist();
    return this.getUser(user._id);
  }

  async updateFavorites(usernameLower, favorites, updatedAt) {
    await this.ready;
    const user = this.data.users[usernameLower];
    if (!user) return null;
    user.favorites = [...favorites];
    user.updatedAt = updatedAt;
    await this.persist();
    return { ...user, favorites: [...favorites] };
  }

  async createSession(session) {
    await this.ready;
    this.prune();
    this.data.sessions[session._id] = {
      ...session,
      createdAt: toIso(session.createdAt),
      expiresAt: toIso(session.expiresAt),
    };
    await this.persist();
  }

  async getSession(tokenHash) {
    await this.ready;
    const session = this.data.sessions[tokenHash];
    if (!session) return null;
    if (new Date(session.expiresAt).getTime() <= Date.now()) {
      delete this.data.sessions[tokenHash];
      return null;
    }
    return session;
  }

  async deleteSession(tokenHash) {
    await this.ready;
    if (this.data.sessions[tokenHash]) {
      delete this.data.sessions[tokenHash];
      await this.persist();
    }
  }

  async close() {
    await this.writeQueue;
  }
}

class MongoStore {
  constructor(client, db) {
    this.client = client;
    this.users = db.collection('users');
    this.sessions = db.collection('sessions');
    this.label = 'MongoDB Atlas';
  }

  static async connect(uri, dbName) {
    const client = new MongoClient(uri, {
      maxPoolSize: Math.min(50, Math.max(5, Number(process.env.MONGODB_MAX_POOL || 20))),
      minPoolSize: 1,
      serverSelectionTimeoutMS: 8000,
      retryWrites: true,
    });
    await client.connect();
    const db = client.db(dbName || 'openplay');
    const store = new MongoStore(client, db);
    await Promise.all([
      store.sessions.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
      store.sessions.createIndex({ userId: 1 }),
    ]);
    return store;
  }

  async getUser(usernameLower) {
    return this.users.findOne({ _id: usernameLower });
  }

  async createUser(user) {
    try {
      await this.users.insertOne(user);
      return user;
    } catch (error) {
      if (error?.code === 11000) throw new DuplicateUserError();
      throw error;
    }
  }

  async updateFavorites(usernameLower, favorites, updatedAt) {
    const result = await this.users.updateOne(
      { _id: usernameLower },
      { $set: { favorites, updatedAt } },
    );
    if (result.matchedCount === 0) return null;
    return this.getUser(usernameLower);
  }

  async createSession(session) {
    await this.sessions.insertOne(session);
  }

  async getSession(tokenHash) {
    return this.sessions.findOne({ _id: tokenHash, expiresAt: { $gt: new Date() } });
  }

  async deleteSession(tokenHash) {
    await this.sessions.deleteOne({ _id: tokenHash });
  }

  async close() {
    await this.client.close();
  }
}

export async function createAuthStore({ mongoUri, mongoDb, dataFile, isProd }) {
  const uri = (mongoUri || '').trim();
  if (uri) {
    try {
      const store = await MongoStore.connect(uri, (mongoDb || 'openplay').trim() || 'openplay');
      console.log('[auth] Accounts use MongoDB Atlas.');
      return store;
    } catch (error) {
      console.error(
        `[auth] MongoDB connection failed: ${error?.message || error}. Falling back to the local account file.`,
      );
    }
  }
  const file = dataFile || path.join(process.cwd(), '.data', 'accounts.json');
  console.log(
    `[auth] Accounts use local file ${file}. Set MONGODB_URI to use MongoDB Atlas for many users.`,
  );
  if (isProd && !uri) {
    console.warn(
      '[auth] Production note: the local account file works on one server only. Set MONGODB_URI to scale across servers.',
    );
  }
  return new FileStore(file);
}

// ---------------------------------------------------------------------------
// Small rate limiter. It slows password guessing without blocking normal use.
// ---------------------------------------------------------------------------
function createLimiter(limit, windowMs) {
  const buckets = new Map();

  function current(key) {
    const now = Date.now();
    const bucket = buckets.get(key);
    if (bucket && bucket.resetAt <= now) {
      buckets.delete(key);
      return null;
    }
    if (buckets.size > 10_000) {
      for (const [itemKey, item] of buckets) {
        if (item.resetAt <= now) buckets.delete(itemKey);
      }
    }
    return bucket || null;
  }

  return {
    check(key) {
      const bucket = current(key);
      return {
        allowed: !bucket || bucket.count < limit,
        retryAfter: bucket ? Math.max(1, Math.ceil((bucket.resetAt - Date.now()) / 1000)) : 0,
      };
    },
    hit(key) {
      const bucket = current(key);
      if (!bucket) buckets.set(key, { count: 1, resetAt: Date.now() + windowMs });
      else bucket.count += 1;
    },
    reset(key) {
      buckets.delete(key);
    },
  };
}

function readCookie(req, name) {
  const header = req.headers.cookie;
  if (!header) return null;
  for (const part of header.split(';')) {
    const index = part.indexOf('=');
    if (index === -1) continue;
    if (part.slice(0, index).trim() !== name) continue;
    try {
      return decodeURIComponent(part.slice(index + 1).trim());
    } catch {
      return null;
    }
  }
  return null;
}

function cookieHeader(req, token, maxAgeMs) {
  const secure = req.secure || req.headers['x-forwarded-proto'] === 'https';
  return `${SESSION_COOKIE}=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${Math.floor(
    maxAgeMs / 1000,
  )}${secure ? '; Secure' : ''}`;
}

const route = (handler) => (req, res, next) => {
  Promise.resolve(handler(req, res, next)).catch(next);
};

// ---------------------------------------------------------------------------
// Auth API router
// ---------------------------------------------------------------------------
export function createAuthRouter(store) {
  const router = express.Router();
  const ipLimiter = createLimiter(120, 15 * 60_000);
  const registerLimiter = createLimiter(40, 60 * 60_000);
  const failureLimiter = createLimiter(12, 15 * 60_000);

  router.use((req, res, next) => {
    res.set('Cache-Control', 'no-store');
    res.set('X-Content-Type-Options', 'nosniff');
    next();
  });
  router.use(express.json({ limit: '32kb' }));

  function requireJson(req, res, next) {
    if (!req.is('application/json')) {
      res.status(415).json({ error: 'Send a JSON request.' });
      return;
    }
    next();
  }

  function limitIp(limiter, req, res) {
    const key = req.ip || req.socket.remoteAddress || 'unknown';
    const status = limiter.check(key);
    if (!status.allowed) {
      res.setHeader('Retry-After', String(status.retryAfter));
      res.status(429).json({ error: 'Too many requests. Please wait a few minutes and try again.' });
      return false;
    }
    limiter.hit(key);
    return true;
  }

  async function readSession(req) {
    const token = readCookie(req, SESSION_COOKIE);
    if (!token || token.length > 200) return null;
    const tokenHash = hashToken(token);
    const session = await store.getSession(tokenHash);
    if (!session) return null;
    return { session, tokenHash };
  }

  async function startSession(userId) {
    const token = crypto.randomBytes(32).toString('base64url');
    const now = new Date();
    await store.createSession({
      _id: hashToken(token),
      userId,
      createdAt: now,
      expiresAt: new Date(now.getTime() + SESSION_TTL_MS),
    });
    return token;
  }

  async function requireUser(req, res, next) {
    try {
      const found = await readSession(req);
      if (!found) {
        res.status(401).json({ error: 'Please sign in again.' });
        return;
      }
      const user = await store.getUser(found.session.userId);
      if (!user) {
        await store.deleteSession(found.tokenHash);
        res.status(401).json({ error: 'Please sign in again.' });
        return;
      }
      req.auth = { user, tokenHash: found.tokenHash };
      next();
    } catch (error) {
      next(error);
    }
  }

  router.get(
    '/me',
    route(async (req, res) => {
      const found = await readSession(req);
      if (!found) {
        res.json({ user: null });
        return;
      }
      const user = await store.getUser(found.session.userId);
      if (!user) {
        await store.deleteSession(found.tokenHash);
        res.json({ user: null });
        return;
      }
      res.json({ user: publicUser(user) });
    }),
  );

  router.post(
    '/register',
    requireJson,
    route(async (req, res) => {
      if (!limitIp(registerLimiter, req, res)) return;
      const { username, usernameLower, password } = validateCredentials(
        req.body?.username,
        req.body?.password,
        true,
      );
      const existing = await store.getUser(usernameLower);
      if (existing) {
        throw new AuthError(409, 'That username is already taken. Try another one or sign in.');
      }
      const passwordHash = await hashPassword(password);
      const now = new Date().toISOString();
      let user;
      try {
        user = await store.createUser({
          _id: usernameLower,
          username,
          usernameLower,
          passwordHash,
          favorites: [],
          createdAt: now,
          updatedAt: now,
        });
      } catch (error) {
        if (error instanceof DuplicateUserError) {
          throw new AuthError(409, 'That username is already taken. Try another one or sign in.');
        }
        throw error;
      }
      const token = await startSession(usernameLower);
      res.setHeader('Set-Cookie', cookieHeader(req, token, SESSION_TTL_MS));
      res.status(201).json({ user: publicUser(user) });
    }),
  );

  router.post(
    '/login',
    requireJson,
    route(async (req, res) => {
      if (!limitIp(ipLimiter, req, res)) return;
      const usernameRaw = typeof req.body?.username === 'string' ? req.body.username.trim() : '';
      const password = typeof req.body?.password === 'string' ? req.body.password : '';
      if (!usernameRaw || !password || usernameRaw.length > 80 || password.length > 128) {
        throw new AuthError(400, 'Enter your username and password.');
      }
      const usernameLower = usernameRaw.toLowerCase();
      const status = failureLimiter.check(usernameLower);
      if (!status.allowed) {
        res.setHeader('Retry-After', String(status.retryAfter));
        throw new AuthError(
          429,
          `Too many sign-in attempts. Try again in about ${Math.max(1, Math.ceil(status.retryAfter / 60))} minutes.`,
        );
      }
      const user = await store.getUser(usernameLower);
      const valid = user
        ? await verifyPassword(password, user.passwordHash)
        : await verifyPassword(password, await dummyHashPromise);
      if (!user || !valid) {
        failureLimiter.hit(usernameLower);
        throw new AuthError(401, 'Incorrect username or password.');
      }
      failureLimiter.reset(usernameLower);
      const token = await startSession(usernameLower);
      res.setHeader('Set-Cookie', cookieHeader(req, token, SESSION_TTL_MS));
      res.json({ user: publicUser(user) });
    }),
  );

  router.post(
    '/logout',
    requireJson,
    route(async (req, res) => {
      const token = readCookie(req, SESSION_COOKIE);
      if (token && token.length <= 200) await store.deleteSession(hashToken(token));
      res.setHeader('Set-Cookie', cookieHeader(req, '', 0));
      res.json({ ok: true });
    }),
  );

  router.put(
    '/favorites',
    requireJson,
    requireUser,
    route(async (req, res) => {
      const favorites = cleanFavorites(req.body?.favorites);
      const updated = await store.updateFavorites(
        req.auth.user.usernameLower,
        favorites,
        new Date().toISOString(),
      );
      if (!updated) throw new AuthError(401, 'Please sign in again.');
      res.json({ user: publicUser(updated) });
    }),
  );

  router.use((_req, res) => {
    res.status(404).json({ error: 'Not found.' });
  });

  // Express error handler for bad JSON, large bodies and unexpected failures.
  router.use((error, _req, res, _next) => {
    if (res.headersSent) return;
    if (error?.type === 'entity.too.large') {
      res.status(413).json({ error: 'Request is too large.' });
      return;
    }
    if (error instanceof SyntaxError) {
      res.status(400).json({ error: 'Invalid request.' });
      return;
    }
    if (error instanceof AuthError) {
      res.status(error.status).json({ error: error.message });
      return;
    }
    console.error('[auth] request failed:', error?.message || error);
    res.status(500).json({ error: 'The account service is busy. Please try again.' });
  });

  return router;
}

import { useCallback, useEffect, useState } from 'react';
import { normalizeFavorites, type FavoriteTeam } from './favorites';

export interface AccountUser {
  username: string;
  favorites: FavoriteTeam[];
  createdAt: string;
  updatedAt: string;
}

export type SyncState = 'idle' | 'saving' | 'saved' | 'error';

export class AccountApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'AccountApiError';
    this.status = status;
  }
}

async function accountRequest<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers: Record<string, string> = { Accept: 'application/json' };
  if (options.body) headers['Content-Type'] = 'application/json';
  let response: Response;
  try {
    response = await fetch(path, {
      ...options,
      credentials: 'same-origin',
      cache: 'no-store',
      headers,
    });
  } catch {
    throw new AccountApiError('Could not reach the server. Check your connection and try again.', 0);
  }
  const data = (await response.json().catch(() => null)) as
    | (T & { error?: string })
    | null;
  if (!response.ok) {
    const message =
      data && typeof data.error === 'string' && data.error
        ? data.error
        : 'Something went wrong. Please try again.';
    throw new AccountApiError(message, response.status);
  }
  return data as T;
}

function normalizeUser(raw: unknown): AccountUser | null {
  if (!raw || typeof raw !== 'object') return null;
  const value = raw as Record<string, unknown>;
  if (typeof value.username !== 'string' || !value.username.trim()) return null;
  const now = new Date().toISOString();
  return {
    username: value.username.trim().slice(0, 20),
    favorites: normalizeFavorites(value.favorites),
    createdAt: typeof value.createdAt === 'string' ? value.createdAt : now,
    updatedAt: typeof value.updatedAt === 'string' ? value.updatedAt : now,
  };
}

export async function saveFavoritesToAccount(favorites: FavoriteTeam[]): Promise<void> {
  await accountRequest<{ user: unknown }>('/api/auth/favorites', {
    method: 'PUT',
    body: JSON.stringify({ favorites }),
  });
}

export function useAccount() {
  const [user, setUser] = useState<AccountUser | null>(null);
  const [checking, setChecking] = useState(true);

  const refresh = useCallback(async () => {
    try {
      const data = await accountRequest<{ user: unknown }>('/api/auth/me');
      setUser(normalizeUser(data?.user));
    } catch {
      // Offline or server unavailable: local favorites still work.
    } finally {
      setChecking(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  useEffect(() => {
    function onOnline() {
      void refresh();
    }
    window.addEventListener('online', onOnline);
    return () => window.removeEventListener('online', onOnline);
  }, [refresh]);

  const signIn = useCallback(async (username: string, password: string) => {
    const data = await accountRequest<{ user: unknown }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    });
    const next = normalizeUser(data?.user);
    if (!next) throw new AccountApiError('Could not sign in. Please try again.', 500);
    setUser(next);
    setChecking(false);
    return next;
  }, []);

  const register = useCallback(async (username: string, password: string) => {
    const data = await accountRequest<{ user: unknown }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    });
    const next = normalizeUser(data?.user);
    if (!next) throw new AccountApiError('Could not create the account. Please try again.', 500);
    setUser(next);
    setChecking(false);
    return next;
  }, []);

  const signOut = useCallback(async () => {
    try {
      await accountRequest<{ ok: boolean }>('/api/auth/logout', {
        method: 'POST',
        body: '{}',
      });
    } catch {
      // Clear the local session state even if the network is down.
    }
    setUser(null);
  }, []);

  const expireSession = useCallback(() => setUser(null), []);

  return { user, checking, signIn, register, signOut, expireSession };
}

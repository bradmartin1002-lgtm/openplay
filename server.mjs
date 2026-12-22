import express from 'express';
import compression from 'compression';
import http from 'node:http';
import zlib from 'node:zlib';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createAuthRouter, createAuthStore } from './auth.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 3000);
const IS_PROD = process.env.NODE_ENV === 'production';
const ESPN = 'https://site.api.espn.com/apis/site/v2/sports';
const ESPN_FALLBACK = 'https://site.web.api.espn.com/apis/site/v2/sports';
const SCAN_INTERVAL_MS = 30_000;
const WINDOW_DAYS = 8;
const RECENT_DAYS = 2;
const DAY_MS = 24 * 60 * 60_000;
const USER_AGENT = 'OpenPlay/1.0 (free-to-watch sports guide)';

const SPORTS = {
  soccer: 'Soccer',
  football: 'Football',
  basketball: 'Basketball',
  hockey: 'Hockey',
  baseball: 'Baseball',
  tennis: 'Tennis',
  golf: 'Golf',
  mma: 'MMA',
  racing: 'Motorsport',
};

const RANGE_SPORTS = new Set(['tennis', 'golf', 'mma', 'racing']);

/** @typedef {{ key: string, sport: string, slug: string, league: string, leagueName: string, mode: 'day' | 'range' }} League */

/** @type {League[]} */
const LEAGUES = [
  { key: 'eng.1', sport: 'soccer', slug: 'eng.1', league: 'Premier League', leagueName: 'English Premier League', mode: 'day' },
  { key: 'esp.1', sport: 'soccer', slug: 'esp.1', league: 'La Liga', leagueName: 'Spanish LALIGA', mode: 'day' },
  { key: 'ita.1', sport: 'soccer', slug: 'ita.1', league: 'Serie A', leagueName: 'Italian Serie A', mode: 'day' },
  { key: 'ger.1', sport: 'soccer', slug: 'ger.1', league: 'Bundesliga', leagueName: 'German Bundesliga', mode: 'day' },
  { key: 'fra.1', sport: 'soccer', slug: 'fra.1', league: 'Ligue 1', leagueName: 'French Ligue 1', mode: 'day' },
  { key: 'uefa.champions', sport: 'soccer', slug: 'uefa.champions', league: 'Champions League', leagueName: 'UEFA Champions League', mode: 'day' },
  { key: 'uefa.europa', sport: 'soccer', slug: 'uefa.europa', league: 'Europa League', leagueName: 'UEFA Europa League', mode: 'day' },
  { key: 'usa.1', sport: 'soccer', slug: 'usa.1', league: 'MLS', leagueName: 'Major League Soccer', mode: 'day' },
  { key: 'mex.1', sport: 'soccer', slug: 'mex.1', league: 'Liga MX', leagueName: 'Mexican Liga BBVA MX', mode: 'day' },
  { key: 'eng.2', sport: 'soccer', slug: 'eng.2', league: 'EFL Championship', leagueName: 'English League Championship', mode: 'day' },
  { key: 'por.1', sport: 'soccer', slug: 'por.1', league: 'Primeira Liga', leagueName: 'Portuguese Primeira Liga', mode: 'day' },
  { key: 'ned.1', sport: 'soccer', slug: 'ned.1', league: 'Eredivisie', leagueName: 'Dutch Eredivisie', mode: 'day' },
  { key: 'ksa.1', sport: 'soccer', slug: 'ksa.1', league: 'Saudi Pro League', leagueName: 'Saudi Pro League', mode: 'day' },
  { key: 'usa.nwsl', sport: 'soccer', slug: 'usa.nwsl', league: 'NWSL', leagueName: 'National Women’s Soccer League', mode: 'day' },
  { key: 'eng.w.1', sport: 'soccer', slug: 'eng.w.1', league: 'Women’s Super League', leagueName: 'English Women’s Super League', mode: 'day' },
  { key: 'uefa.wchampions', sport: 'soccer', slug: 'uefa.wchampions', league: 'Women’s Champions League', leagueName: 'UEFA Women’s Champions League', mode: 'day' },
  { key: 'bra.1', sport: 'soccer', slug: 'bra.1', league: 'Brasileirão', leagueName: 'Brazilian Serie A', mode: 'day' },
  { key: 'arg.1', sport: 'soccer', slug: 'arg.1', league: 'Liga Profesional', leagueName: 'Argentine Liga Profesional de Fútbol', mode: 'day' },
  { key: 'conmebol.libertadores', sport: 'soccer', slug: 'conmebol.libertadores', league: 'Libertadores', leagueName: 'CONMEBOL Libertadores', mode: 'day' },

  { key: 'nfl', sport: 'football', slug: 'nfl', league: 'NFL', leagueName: 'National Football League', mode: 'day' },
  { key: 'college-football', sport: 'football', slug: 'college-football', league: 'College Football', leagueName: 'NCAA Football', mode: 'day' },

  { key: 'nba', sport: 'basketball', slug: 'nba', league: 'NBA', leagueName: 'National Basketball Association', mode: 'day' },
  { key: 'wnba', sport: 'basketball', slug: 'wnba', league: 'WNBA', leagueName: 'Women’s National Basketball Association', mode: 'day' },
  { key: 'mens-college-basketball', sport: 'basketball', slug: 'mens-college-basketball', league: 'Men’s College Basketball', leagueName: 'NCAA Men’s Basketball', mode: 'day' },
  { key: 'womens-college-basketball', sport: 'basketball', slug: 'womens-college-basketball', league: 'Women’s College Basketball', leagueName: 'NCAA Women’s Basketball', mode: 'day' },
  { key: 'nbl', sport: 'basketball', slug: 'nbl', league: 'NBL', leagueName: 'Australian National Basketball League', mode: 'day' },

  { key: 'nhl', sport: 'hockey', slug: 'nhl', league: 'NHL', leagueName: 'National Hockey League', mode: 'day' },
  { key: 'pwhl', sport: 'hockey', slug: 'pwhl', league: 'PWHL', leagueName: 'Professional Women’s Hockey League', mode: 'day' },
  { key: 'mens-college-hockey', sport: 'hockey', slug: 'mens-college-hockey', league: 'NCAA Hockey', leagueName: 'NCAA Men’s Ice Hockey', mode: 'day' },
  { key: 'fphl', sport: 'hockey', slug: 'fphl', league: 'FPHL', leagueName: 'Federal Prospects Hockey League', mode: 'day' },

  { key: 'mlb', sport: 'baseball', slug: 'mlb', league: 'MLB', leagueName: 'Major League Baseball', mode: 'day' },

  { key: 'atp', sport: 'tennis', slug: 'atp', league: 'ATP Tour', leagueName: 'ATP Tour', mode: 'range' },
  { key: 'wta', sport: 'tennis', slug: 'wta', league: 'WTA Tour', leagueName: 'WTA Tour', mode: 'range' },
  { key: 'pga', sport: 'golf', slug: 'pga', league: 'PGA Tour', leagueName: 'PGA Tour', mode: 'range' },
  { key: 'lpga', sport: 'golf', slug: 'lpga', league: 'LPGA Tour', leagueName: 'LPGA Tour', mode: 'range' },
  { key: 'ufc', sport: 'mma', slug: 'ufc', league: 'UFC', leagueName: 'Ultimate Fighting Championship', mode: 'range' },
  { key: 'f1', sport: 'racing', slug: 'f1', league: 'Formula 1', leagueName: 'Formula 1', mode: 'range' },
  { key: 'nascar-premier', sport: 'racing', slug: 'nascar-premier', league: 'NASCAR Cup', leagueName: 'NASCAR Cup Series', mode: 'range' },
];

const LINKS = {
  pwhl: 'https://www.thepwhl.com/en/where-to-watch',
  pwhlYouTube: 'https://www.youtube.com/@thepwhlofficial',
  fifaPlus: 'https://www.fifa.com/en/watch',
  uefaTv: 'https://www.uefa.tv/schedule',
  nwslPlus: 'https://plus.nwslsoccer.com/',
  gleague: 'https://gleague.nba.com/schedule',
  mlbTv: 'https://www.mlb.com/tv',
  redBullTv: 'https://www.redbull.com/int-en/tv/',
  espnRadio: 'https://www.espn.com/espnradio/',
  talkSport: 'https://talksport.com/live/',
};

const FREE_TV = {
  pwhlCom: {
    label: 'Watch free on PWHL.com',
    url: LINKS.pwhl,
    kind: 'free_match',
    region: 'Worldwide outside Canada',
    note: 'Every PWHL regular-season game streams free on PWHL.com and the league YouTube channel outside Canada. In Canada, games are free on YouTube when not on a national partner.',
  },
  pwhlYouTube: {
    label: 'PWHL on YouTube',
    url: LINKS.pwhlYouTube,
    kind: 'free_match',
    region: 'Worldwide outside Canada',
    note: 'Official free live stream of PWHL games. In Canada, only games not carried by a national partner are free on YouTube.',
  },
  fifaPlus: {
    label: 'FIFA+ free football',
    url: LINKS.fifaPlus,
    kind: 'free_explore',
    region: 'Selected regions',
    note: 'Free football matches, replays and highlights. What is free depends on your country and the competition.',
  },
  uefaTv: {
    label: 'UEFA.tv free football',
    url: LINKS.uefaTv,
    kind: 'free_explore',
    region: 'Selected regions',
    note: 'Free live youth, women’s and futsal matches plus draws. Top men’s club matches are not shown live on UEFA.tv.',
  },
  nwslPlus: {
    label: 'NWSL+ free stream',
    url: LINKS.nwslPlus,
    kind: 'free_check',
    region: 'US: select matches · Most other countries: all matches',
    note: 'NWSL+ is free with an account. Check the NWSL schedule to confirm this match is on NWSL+ in your country.',
  },
  gleague: {
    label: 'Free G League on NBA.com',
    url: LINKS.gleague,
    kind: 'free_explore',
    region: 'Selected regions',
    note: 'NBA G League games not carried by a national partner stream free on NBA.com and the NBA app.',
  },
  mlbTv: {
    label: 'MLB.TV free game of the day',
    url: LINKS.mlbTv,
    kind: 'free_explore',
    region: 'Selected regions',
    note: 'During the season, MLB.TV offers one free game each day. Blackout rules may apply.',
  },
  redBullTv: {
    label: 'Red Bull TV free live sport',
    url: LINKS.redBullTv,
    kind: 'free_explore',
    region: 'Worldwide',
    note: 'Free 24/7 action sports and motorsport. It does not carry every race.',
  },
  espnRadio: {
    label: 'ESPN Radio',
    url: LINKS.espnRadio,
    kind: 'listen',
    region: 'Worldwide',
    note: 'Free sports talk and live radio. Whether your game is called depends on broadcast rights.',
  },
  talkSport: {
    label: 'talkSPORT live radio',
    url: LINKS.talkSport,
    kind: 'listen',
    region: 'Selected regions',
    note: 'Free live radio in supported regions. Commentary rights vary by competition.',
  },
};

const OTA_NETWORKS = {
  ABC: {
    label: 'Free TV with an antenna: ABC',
    url: 'https://abc.com/',
    note: 'Free over the air with a TV antenna in the US. The ABC app needs a participating TV provider for live streams.',
  },
  CBS: {
    label: 'Free TV with an antenna: CBS',
    url: 'https://www.cbs.com/',
    note: 'Free over the air with a TV antenna in the US. The CBS app needs a participating TV provider for live streams.',
  },
  FOX: {
    label: 'Free TV with an antenna: FOX',
    url: 'https://www.fox.com/',
    note: 'Free over the air with a TV antenna in the US. The FOX app needs a participating TV provider for live streams.',
  },
  NBC: {
    label: 'Free TV with an antenna: NBC',
    url: 'https://www.nbc.com/',
    note: 'Free over the air with a TV antenna in the US. The NBC app needs a participating TV provider for live streams.',
  },
  ION: {
    label: 'Free TV: ION',
    url: 'https://iontelevision.com/find-us',
    note: 'Free over the air with a TV antenna in the US. Use the official ION locator to find your channel.',
  },
  CBC: {
    label: 'Free TV in Canada: CBC',
    url: 'https://gem.cbc.ca/',
    note: 'Free on CBC TV and CBC Gem in Canada. Some live sport needs a free CBC account or TV provider sign-in.',
  },
  BBC: {
    label: 'Free TV in the UK: BBC',
    url: 'https://www.bbc.co.uk/sport',
    note: 'Free on BBC TV and BBC iPlayer in the UK. Some live events need a free BBC account.',
  },
  ITV: {
    label: 'Free TV in the UK: ITV',
    url: 'https://www.itv.com/watch',
    note: 'Free on ITV and ITVX in the UK with a free account.',
  },
  SBS: {
    label: 'Free TV in Australia: SBS',
    url: 'https://www.sbs.com.au/ondemand/sport',
    note: 'Free on SBS and SBS On Demand in Australia.',
  },
};

function youtubeHighlight(handle, label, note) {
  return {
    label,
    url: `https://www.youtube.com/@${handle}`,
    kind: 'highlights',
    region: 'Worldwide',
    note,
  };
}

// Official league and tour YouTube channels. They post free highlights, recaps
// and clips. Every URL was checked and points to the league's own channel.
const HIGHLIGHTS = {
  'eng.1': youtubeHighlight('premierleague', 'Premier League highlights', 'Free match highlights, recaps and top plays from the official Premier League YouTube channel.'),
  'esp.1': youtubeHighlight('LaLiga', 'LaLiga highlights', 'Free match highlights, recaps and top plays from the official LaLiga YouTube channel.'),
  'ita.1': youtubeHighlight('SerieA', 'Serie A highlights', 'Free match highlights, recaps and top plays from the official Serie A YouTube channel.'),
  'ger.1': youtubeHighlight('Bundesliga', 'Bundesliga highlights', 'Free match highlights, recaps and top plays from the official Bundesliga YouTube channel.'),
  'fra.1': youtubeHighlight('Ligue1', 'Ligue 1 highlights', 'Free match highlights, recaps and top plays from the official Ligue 1 YouTube channel.'),
  'uefa.champions': youtubeHighlight('UEFA', 'UEFA highlights on YouTube', 'Free highlights, recaps and classic moments from UEFA competitions.'),
  'uefa.europa': youtubeHighlight('UEFAEuropaLeague', 'Europa League highlights', 'Free highlights and recaps from the UEFA Europa League on its official YouTube channel.'),
  'usa.1': youtubeHighlight('MLS', 'MLS highlights', 'Free match highlights, recaps and top plays from the official MLS YouTube channel.'),
  'mex.1': youtubeHighlight('LigaBBVAMX', 'Liga MX highlights', 'Free match highlights, recaps and top plays from the official Liga MX YouTube channel.'),
  'eng.2': youtubeHighlight('EFL', 'EFL highlights', 'Free match highlights, recaps and top plays from the official EFL YouTube channel.'),
  'usa.nwsl': youtubeHighlight('NWSLsoccer', 'NWSL highlights on YouTube', 'Free highlights, clips and archive videos from the NWSL. NWSL+ carries live games and replays in supported regions.'),
  'eng.w.1': youtubeHighlight('BarclaysWSL', 'Women’s Super League highlights', 'Free highlights and clips from the Barclays Women’s Super League on its official YouTube channel.'),
  'uefa.wchampions': youtubeHighlight('UEFA', 'UEFA women’s highlights', 'Free highlights and recaps from UEFA women’s competitions on the official UEFA YouTube channel.'),
  'bra.1': youtubeHighlight('Brasileirao', 'Brasileirão highlights', 'Free match highlights and recaps from the official Brasileirão YouTube channel.'),
  'arg.1': youtubeHighlight('LigaProfesional', 'Liga Profesional highlights', 'Free match highlights and recaps from the official Liga Profesional YouTube channel.'),
  'conmebol.libertadores': youtubeHighlight('Libertadores', 'Libertadores highlights', 'Free match highlights and recaps from the official CONMEBOL Libertadores YouTube channel.'),
  nfl: youtubeHighlight('NFL', 'NFL highlights on YouTube', 'Free game highlights, recaps and features from the official NFL YouTube channel.'),
  'college-football': youtubeHighlight('CFBPlayoff', 'College Football Playoff highlights', 'Free highlights and recaps from the official College Football Playoff YouTube channel.'),
  nba: youtubeHighlight('NBA', 'NBA highlights on YouTube', 'Free game highlights, recaps and classic clips from the official NBA YouTube channel.'),
  wnba: youtubeHighlight('WNBA', 'WNBA highlights on YouTube', 'Free game highlights, recaps and features from the official WNBA YouTube channel.'),
  'mens-college-basketball': youtubeHighlight('MarchMadness', 'March Madness highlights', 'Free highlights and recaps from the official NCAA March Madness YouTube channel.'),
  'womens-college-basketball': youtubeHighlight('NCAA', 'NCAA highlights on YouTube', 'Free NCAA highlights, including women’s college basketball, on the official NCAA YouTube channel.'),
  nbl: youtubeHighlight('NBL', 'NBL highlights on YouTube', 'Free highlights and recaps from the official Australian NBL YouTube channel.'),
  nhl: youtubeHighlight('NHL', 'NHL highlights on YouTube', 'Free game highlights, recaps and features from the official NHL YouTube channel.'),
  pwhl: youtubeHighlight('thepwhlofficial', 'PWHL highlights & replays on YouTube', 'Free highlights, recaps and replays from the official PWHL YouTube channel.'),
  'mens-college-hockey': youtubeHighlight('NCAAHockey', 'NCAA Hockey highlights', 'Free highlights and clips from NCAA men’s ice hockey on the official NCAA Hockey YouTube channel.'),
  mlb: youtubeHighlight('MLB', 'MLB highlights on YouTube', 'Free highlights, big plays and classic moments from the official MLB YouTube channel.'),
  atp: youtubeHighlight('ATPTour', 'ATP Tour highlights', 'Free match highlights, best points and classic rallies from the official ATP Tour YouTube channel.'),
  wta: youtubeHighlight('WTA', 'WTA highlights', 'Free match highlights and best moments from the official WTA YouTube channel.'),
  pga: youtubeHighlight('PGATOUR', 'PGA Tour highlights', 'Free shot highlights, round recaps and features from the official PGA Tour YouTube channel.'),
  lpga: youtubeHighlight('LPGA', 'LPGA highlights', 'Free highlights and features from the official LPGA Tour YouTube channel.'),
  ufc: youtubeHighlight('UFC', 'UFC highlights on YouTube', 'Free fight highlights, finishes and previews from the official UFC YouTube channel.'),
  f1: youtubeHighlight('Formula1', 'Formula 1 highlights', 'Free race highlights, qualifying recaps and features from the official Formula 1 YouTube channel.'),
  'nascar-premier': youtubeHighlight('NASCAR', 'NASCAR highlights', 'Free race highlights, recaps and features from the official NASCAR YouTube channel.'),
};

const WATCH_PRIORITY = { free_match: 0, free_check: 1, free_explore: 2, highlights: 3, listen: 4, official: 5 };

// ---------------------------------------------------------------------------
// Date helpers. ESPN's scoreboard day is based on US Eastern time.
// ---------------------------------------------------------------------------
const etFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'America/New_York',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

function etDateString(date) {
  const parts = etFormatter.formatToParts(date);
  const get = (type) => parts.find((part) => part.type === type)?.value || '';
  return `${get('year')}-${get('month')}-${get('day')}`;
}

function addDays(dateString, days) {
  const date = new Date(`${dateString}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

function compactDate(dateString) {
  return dateString.replaceAll('-', '');
}

// ---------------------------------------------------------------------------
// Upstream fetch with a small in-memory cache.
// Live and near-term days refresh every 25s. Future days refresh every 5 min.
// ---------------------------------------------------------------------------
const responseCache = new Map();

async function rawFetch(url, timeoutMs) {
  return fetch(url, {
    headers: { Accept: 'application/json', 'User-Agent': USER_AGENT },
    signal: AbortSignal.timeout(timeoutMs),
  });
}

async function fetchJson(url, timeoutMs = 9_000) {
  let response;
  try {
    response = await rawFetch(url, timeoutMs);
  } catch (error) {
    if (!url.startsWith(ESPN)) throw error;
    response = await rawFetch(url.replace(ESPN, ESPN_FALLBACK), timeoutMs);
  }
  // Some networks block the main ESPN API host. Try the web host before failing.
  if (!response.ok && url.startsWith(ESPN)) {
    response = await rawFetch(url.replace(ESPN, ESPN_FALLBACK), timeoutMs);
  }
  if (!response.ok) {
    throw new Error(`Upstream responded ${response.status}`);
  }
  return response.json();
}

async function fetchCached(url, ttlMs) {
  const cached = responseCache.get(url);
  if (cached && cached.expiresAt > Date.now()) return cached.data;
  try {
    const data = await fetchJson(url);
    responseCache.set(url, { data, expiresAt: Date.now() + ttlMs });
    return data;
  } catch (error) {
    // Keep a usable schedule if the upstream feed has a short outage.
    if (cached) return cached.data;
    throw error;
  }
}

async function mapLimit(items, limit, worker) {
  const results = new Array(items.length);
  let cursor = 0;
  async function run() {
    while (cursor < items.length) {
      const index = cursor++;
      results[index] = await worker(items[index], index);
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, run));
  return results;
}

// ---------------------------------------------------------------------------
// FPHL (Federal Prospects Hockey League) official stats feed.
// The league's stats site (federalhockey.com/stats) is powered by
// Digitallyshift. A free public login ticket opens the same score and schedule
// tables that the official site shows.
// ---------------------------------------------------------------------------
const FPHL_API = 'https://web.api.digitalshift.ca';
const FPHL_CLIENT_SERVICE_ID = '603c74d0-0ed2-4d3f-8171-b447f9398da4';
const FPHL_LEAGUE_ID = 182;
const FPHL_SEASON_ID = 10958;
const FPHL_LIVE_URL = 'https://www.federalhockey.com/fphl-live';
const FPHL_TTL_MS = 25_000;
const FPHL_CACHE_KEY = 'fphl:official-feed';

let fphlTicket = null;
let fphlTicketPromise = null;

async function fphlLogin() {
  if (fphlTicket) return fphlTicket;
  if (!fphlTicketPromise) {
    fphlTicketPromise = (async () => {
      const response = await fetch(`${FPHL_API}/login`, {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json;charset=UTF-8',
          'User-Agent': USER_AGENT,
        },
        body: JSON.stringify({ client_service_id: FPHL_CLIENT_SERVICE_ID }),
        signal: AbortSignal.timeout(9_000),
      });
      if (!response.ok) throw new Error(`FPHL login responded ${response.status}`);
      const data = await response.json();
      const hash = data?.ticket?.hash;
      if (!hash) throw new Error('FPHL login returned no ticket');
      fphlTicket = hash;
      return hash;
    })().finally(() => {
      fphlTicketPromise = null;
    });
  }
  return fphlTicketPromise;
}

async function fphlGet(path, retry = true) {
  const ticket = await fphlLogin();
  const response = await fetch(`${FPHL_API}${path}`, {
    headers: {
      Accept: 'application/json',
      Authorization: `ticket="${ticket}"`,
      'User-Agent': USER_AGENT,
    },
    signal: AbortSignal.timeout(9_000),
  });
  if (response.status === 401 && retry) {
    fphlTicket = null;
    return fphlGet(path, false);
  }
  if (!response.ok) throw new Error(`FPHL feed responded ${response.status}`);
  return response.json();
}

// The first page of each table embeds its rows as an Angular ng-init value.
function parseNgInitRows(html, name) {
  const marker = `ctrl.${name}=`;
  const start = html.indexOf(marker);
  if (start < 0) return [];
  const from = start + marker.length;
  const close = html.indexOf(']"', from);
  if (close < 0) return [];
  const raw = html
    .slice(from, close + 1)
    .replaceAll('&quot;', '"')
    .replaceAll('&#039;', "'")
    .replaceAll('&lt;', '<')
    .replaceAll('&gt;', '>')
    .replaceAll('&amp;', '&');
  try {
    const rows = JSON.parse(raw);
    return Array.isArray(rows) ? rows : [];
  } catch {
    return [];
  }
}

async function fetchFphlFeed(windowEndDate) {
  const cached = responseCache.get(FPHL_CACHE_KEY);
  if (cached && cached.expiresAt > Date.now()) return cached.data;
  try {
    const [scoresPage, schedulePage] = await Promise.all([
      fphlGet(`/partials/stats/scores/table?season_id=${FPHL_SEASON_ID}`),
      fphlGet(`/partials/stats/schedule/table?season_id=${FPHL_SEASON_ID}`),
    ]);
    const scores = parseNgInitRows(String(scoresPage?.content || ''), 'scores');
    const schedule = parseNgInitRows(String(schedulePage?.content || ''), 'schedule');

    // The first schedule page holds the next 40 games. Load more when the
    // eight-day window reaches past the end of that page.
    for (let page = 0; page < 3; page++) {
      const last = schedule.at(-1);
      if (!last?.id || !last.date || last.date >= windowEndDate) break;
      const next = await fphlGet(
        `/partials/stats/schedule/table?season_id=${FPHL_SEASON_ID}&start_id=${encodeURIComponent(last.id)}&offset=1&limit=20`,
      );
      const rows = Array.isArray(next?.schedule) ? next.schedule : [];
      if (!rows.length) break;
      schedule.push(...rows);
    }

    const merged = new Map();
    for (const entry of scores) {
      if (entry?.type === 'game' && entry.id) merged.set(entry.id, entry);
    }
    for (const entry of schedule) {
      if (entry?.type === 'game' && entry.id && !merged.has(entry.id)) merged.set(entry.id, entry);
    }
    const data = { entries: [...merged.values()] };
    responseCache.set(FPHL_CACHE_KEY, { data, expiresAt: Date.now() + FPHL_TTL_MS });
    return data;
  } catch (error) {
    if (cached) return cached.data;
    throw error;
  }
}

// ---------------------------------------------------------------------------
// Normalisation
// ---------------------------------------------------------------------------
function normalizeTeam(competitor) {
  if (!competitor) return null;
  const team = competitor.team || {};
  const name = team.displayName || team.name || team.shortDisplayName || 'TBD';
  const fallbackAbbr = name
    .split(/\s+/)
    .map((part) => part[0])
    .join('')
    .slice(0, 4)
    .toUpperCase();
  return {
    name,
    shortName: team.shortName || team.name || name,
    abbr: team.abbreviation || fallbackAbbr || 'TBD',
    logo: team.logo || team.logos?.[0]?.href || null,
    color: team.color || null,
    record: competitor.records?.[0]?.summary || null,
    score: competitor.score !== undefined && competitor.score !== null ? String(competitor.score) : null,
    winner: Boolean(competitor.winner),
  };
}

function eventLink(event, league) {
  const links = event.links || [];
  const summary = links.find((link) => Array.isArray(link.rel) && link.rel.includes('summary'));
  const href = summary?.href || links[0]?.href;
  if (href) return href;
  const path = league.sport === 'soccer' ? 'soccer' : league.sport === 'mma' ? 'mma' : league.sport;
  return `https://www.espn.com/${path}/`;
}

function collectBroadcasts(comp) {
  const names = new Set();
  for (const broadcast of comp?.broadcasts || []) {
    for (const name of broadcast.names || []) {
      if (name) names.add(String(name).trim());
    }
  }
  for (const broadcast of comp?.geoBroadcasts || []) {
    if (broadcast.media?.shortName) names.add(String(broadcast.media.shortName).trim());
  }
  for (const broadcast of comp?.tvBroadcasts || []) {
    if (broadcast.network) names.add(String(broadcast.network).trim());
  }
  return [...names].filter(Boolean);
}

function buildWatch(league, broadcasts, matchLink, state) {
  const options = [];
  const officialOption = {
    label: 'Official match centre',
    url: matchLink,
    kind: 'official',
    region: 'Worldwide',
    note:
      league.key === 'fphl'
        ? 'Open the official FPHL game page for scores, stats and team broadcast links.'
        : 'Open the official ESPN match page for TV listings, live scores and match details.',
  };

  if (state === 'post') {
    // Finished games: offer only official recap, highlights and replay links.
    const recapOptions = [];
    if (league.key === 'usa.nwsl') {
      recapOptions.push({
        ...FREE_TV.nwslPlus,
        kind: 'free_explore',
        label: 'NWSL+ free replays & highlights',
        note: 'NWSL+ carries free replays and highlights from every NWSL match. Availability differs by country.',
      });
    }
    if (league.sport === 'soccer') {
      recapOptions.push({ ...FREE_TV.fifaPlus });
      if (league.key.startsWith('uefa.')) recapOptions.push({ ...FREE_TV.uefaTv });
    }
    const highlight = HIGHLIGHTS[league.key];
    if (highlight) recapOptions.push({ ...highlight });
    recapOptions.push(officialOption);
    recapOptions.sort((a, b) => WATCH_PRIORITY[a.kind] - WATCH_PRIORITY[b.kind]);

    const recapPrimary =
      recapOptions.find((option) => option.kind === 'highlights') ||
      recapOptions.find((option) => option.kind === 'free_explore') ||
      officialOption;
    const hasHighlights = recapPrimary.kind === 'highlights';
    return {
      status: 'official',
      label: hasHighlights ? 'Highlights & recap' : 'Official recap',
      badge: hasHighlights ? 'Highlights & recap' : 'Final · recap',
      summary: hasHighlights
        ? 'This game has finished. Watch free highlights and recaps on the official channel, or open the match centre for more.'
        : 'This game has finished. Open the official match centre for results, highlights and replays.',
      primary: recapPrimary,
      options: recapOptions,
    };
  }

  if (league.key === 'pwhl') {
    options.push({ ...FREE_TV.pwhlCom });
    options.push({ ...FREE_TV.pwhlYouTube });
  }

  if (league.key === 'fphl') {
    options.push({
      label: 'FPHL LIVE team broadcasts',
      url: FPHL_LIVE_URL,
      kind: 'official',
      region: 'Selected regions',
      note: 'The official FPHL LIVE page links each team’s broadcast network schedule. Availability and cost depend on the team.',
    });
  }

  if (league.key === 'usa.nwsl') {
    options.push({ ...FREE_TV.nwslPlus });
  }

  // Free over-the-air networks. Add one clear option per network, if listed.
  for (const network of broadcasts) {
    const cleanName = network.trim();
    const ota = OTA_NETWORKS[cleanName];
    if (!ota) continue;
    if (options.some((option) => option.kind === 'free_check' && option.label === ota.label)) continue;
    options.push({ ...ota, kind: 'free_check', region: 'Free-to-air TV' });
  }

  // Official free hubs that may carry free sport, but not necessarily this game.
  if (league.sport === 'soccer') {
    options.push({ ...FREE_TV.fifaPlus });
    if (league.key.startsWith('uefa.')) options.push({ ...FREE_TV.uefaTv });
  } else if (league.sport === 'basketball') {
    options.push({ ...FREE_TV.gleague });
  } else if (league.sport === 'baseball') {
    options.push({ ...FREE_TV.mlbTv });
  } else if (league.sport === 'racing') {
    options.push({ ...FREE_TV.redBullTv });
  }

  // Official highlights and recap channels for this league.
  const highlight = HIGHLIGHTS[league.key];
  if (highlight) options.push({ ...highlight });

  // Free listening options.
  options.push({ ...FREE_TV.espnRadio });
  if (league.sport === 'soccer') options.push({ ...FREE_TV.talkSport });

  // Always give the user the official match page.
  options.push(officialOption);

  options.sort((a, b) => WATCH_PRIORITY[a.kind] - WATCH_PRIORITY[b.kind]);

  const freeMatch = options.find((option) => option.kind === 'free_match');
  const freeCheck = options.find((option) => option.kind === 'free_check');
  const official = options.find((option) => option.kind === 'official');

  if (freeMatch) {
    return {
      status: 'free',
      label: 'Free stream found',
      badge: 'Free stream',
      summary: freeMatch.note,
      primary: freeMatch,
      options,
    };
  }

  if (freeCheck) {
    return {
      status: 'check',
      label: 'Free view to check',
      badge: 'Free view to check',
      summary: freeCheck.note,
      primary: freeCheck,
      options,
    };
  }

  return {
    status: 'official',
    label: 'Official options only',
    badge: 'Official options',
    summary: 'No free stream is confirmed for this game. Open the official match centre for broadcast options. FreeFinder keeps checking.',
    primary: official,
    options,
  };
}

function normalizeEvent(event, league, now, startMs, windowEndMs) {
  const statusType = event.status?.type || {};
  const state = statusType.state || 'pre';

  const comp = event.competitions?.[0];
  const startRaw = event.date || comp?.date;
  const start = startRaw ? new Date(startRaw) : null;
  if (!start || Number.isNaN(start.getTime())) return null;

  const endRaw = event.endDate || comp?.endDate || null;
  const end = endRaw ? new Date(endRaw) : null;
  const eventEndMs = end && !Number.isNaN(end.getTime()) ? end.getTime() : null;
  const startTime = start.getTime();
  const isRangeSport = RANGE_SPORTS.has(league.sport);

  // The user-facing window: live now, recent finals from the last 2 days,
  // and games through the next 8 days.
  if (startTime > windowEndMs) return null;

  if (state === 'post') {
    const recentCutoff = startMs - (RECENT_DAYS * DAY_MS + 12 * 60 * 60_000);
    if (startTime < recentCutoff) return null;
  } else if (state === 'pre') {
    const effectiveStart = startTime;
    const effectiveEnd = eventEndMs && eventEndMs > startTime ? eventEndMs : startTime;
    if (effectiveEnd < startMs - 30 * 60_000) return null;
    if (!isRangeSport && effectiveStart < startMs - 3 * 60 * 60_000) return null;
  } else if (state === 'in') {
    const effectiveEnd = eventEndMs && eventEndMs > startTime ? eventEndMs : startTime + 6 * 60 * 60_000;
    if (effectiveEnd < startMs - 6 * 60 * 60_000) return null;
  }

  const competitors = comp?.competitors || [];
  let kind = 'event';
  let home = null;
  let away = null;

  if (!isRangeSport && competitors.length >= 2) {
    const homeCompetitor = competitors.find((item) => item.homeAway === 'home');
    const awayCompetitor = competitors.find((item) => item.homeAway === 'away');
    if (homeCompetitor?.team && awayCompetitor?.team) {
      home = normalizeTeam(homeCompetitor);
      away = normalizeTeam(awayCompetitor);
      kind = 'match';
    } else {
      const teamCompetitors = competitors.filter((item) => item.team);
      if (teamCompetitors.length >= 2) {
        home = normalizeTeam(teamCompetitors[0]);
        away = normalizeTeam(teamCompetitors[1]);
        kind = 'match';
      }
    }
  }

  const title = kind === 'match' ? `${home.name} vs ${away.name}` : event.name || `${league.league} event`;
  const participants =
    kind === 'event' && (league.sport === 'golf' || league.sport === 'racing')
      ? competitors
          .slice(0, 3)
          .map((item) => item.athlete?.displayName || item.team?.displayName || item.name)
          .filter(Boolean)
      : [];

  const broadcastNames = collectBroadcasts(comp);
  const matchLink = eventLink(event, league);
  const watch = buildWatch(league, broadcastNames, matchLink, state);

  const venue = comp?.venue?.fullName || comp?.venue?.displayName || event.venue?.displayName || null;
  const address = comp?.venue?.address;
  const location = address
    ? [address.city, address.state, address.country].filter(Boolean).join(', ') || null
    : null;

  const broadcastLabel = broadcastNames.slice(0, 6).join(' ');
  const search = [
    title,
    league.league,
    league.leagueName,
    SPORTS[league.sport],
    home?.name,
    home?.abbr,
    away?.name,
    away?.abbr,
    venue,
    broadcastLabel,
    ...participants,
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();

  return {
    id: `${league.key}:${event.id}`,
    eventId: String(event.id),
    sport: league.sport,
    sportLabel: SPORTS[league.sport],
    league: league.league,
    leagueName: league.leagueName,
    leagueSlug: league.key,
    kind,
    title,
    start: start.toISOString(),
    end: end && !Number.isNaN(end.getTime()) ? end.toISOString() : null,
    status: {
      state,
      detail: statusType.detail || statusType.description || '',
      shortDetail: statusType.shortDetail || statusType.description || '',
      clock: state === 'in' ? event.status?.displayClock || null : null,
      period: state === 'in' && event.status?.period ? String(event.status.period) : null,
    },
    venue,
    location,
    home,
    away,
    participants,
    broadcasts: broadcastNames.slice(0, 8),
    link: matchLink,
    watch,
    search,
  };
}

// ---------------------------------------------------------------------------
// FPHL normalisation
// ---------------------------------------------------------------------------
function fphlTeam(entry, side, score, winner) {
  const logo = entry[`${side}_team_logo_url`];
  const name = entry[`${side}_team`] || 'TBD';
  const short = entry[`${side}_team_short`] || '';
  return {
    name,
    shortName: short || name,
    abbr: short ? short.toUpperCase().slice(0, 4) : name.slice(0, 3).toUpperCase(),
    logo: logo?.medium || logo?.full || logo?.small || null,
    color: null,
    record: null,
    score: score !== null ? String(score) : null,
    winner,
  };
}

function normalizeFphlGame(entry, league, startMs, windowEndMs) {
  const startRaw = entry.datetime_tz || (entry.date && entry.time ? `${entry.date}T${entry.time}` : null);
  const start = startRaw ? new Date(startRaw) : null;
  if (!start || Number.isNaN(start.getTime())) return null;
  const startTime = start.getTime();
  if (startTime > windowEndMs) return null;

  const rawStatus = String(entry.status || '').trim();
  const statusKey = rawStatus.toLowerCase();
  if (/cancel|postpon|delay|suspend/.test(statusKey)) return null;

  let state = 'pre';
  if (/final|forfeit/.test(statusKey)) state = 'post';
  else if (/in progress|live|intermission|overtime|shootout|halftime|warm/.test(statusKey)) state = 'in';

  const recentCutoff = startMs - (RECENT_DAYS * DAY_MS + 12 * 60 * 60_000);
  if (state === 'post' && startTime < recentCutoff) return null;
  if (state === 'pre' && startTime < startMs - 3 * 60 * 60_000) return null;
  if (state === 'in' && startTime < startMs - 10 * 60 * 60_000) return null;

  const toScore = (value) => {
    if (value === null || value === undefined || value === '') return null;
    const number = Number(value);
    return Number.isFinite(number) ? number : null;
  };
  const homeScore = state === 'pre' ? null : toScore(entry.home_score);
  const awayScore = state === 'pre' ? null : toScore(entry.away_score);
  const homeWon = state === 'post' && homeScore !== null && awayScore !== null && homeScore > awayScore;
  const awayWon = state === 'post' && homeScore !== null && awayScore !== null && awayScore > homeScore;

  const home = fphlTeam(entry, 'home', homeScore, homeWon);
  const away = fphlTeam(entry, 'away', awayScore, awayWon);
  const title = `${home.name} vs ${away.name}`;

  let detail = 'Scheduled';
  if (state === 'post') {
    if (/final/.test(statusKey)) {
      detail = entry.shootout ? 'Final/SO' : entry.overtime ? 'Final/OT' : 'Final';
    } else {
      detail = rawStatus;
    }
  } else if (state === 'in') {
    detail = rawStatus || 'In Progress';
  }

  const matchLink = entry.external_url || `https://www.federalhockey.com/stats#/${FPHL_LEAGUE_ID}/game/${entry.game_id}`;
  const watch = buildWatch(league, [], matchLink, state);
  const venue = entry.facility || null;
  const location = entry.facility_address || null;
  const search = [
    title,
    league.league,
    league.leagueName,
    SPORTS[league.sport],
    home.name,
    home.abbr,
    away.name,
    away.abbr,
    venue,
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();

  return {
    id: `${league.key}:${entry.game_id}`,
    eventId: String(entry.game_id),
    sport: league.sport,
    sportLabel: SPORTS[league.sport],
    league: league.league,
    leagueName: league.leagueName,
    leagueSlug: league.key,
    kind: 'match',
    title,
    start: start.toISOString(),
    end: null,
    status: { state, detail, shortDetail: detail, clock: null, period: null },
    venue,
    location,
    home,
    away,
    participants: [],
    broadcasts: [],
    link: matchLink,
    watch,
    search,
  };
}

// ---------------------------------------------------------------------------
// Full scan
// ---------------------------------------------------------------------------
async function buildSnapshot() {
  const startedAt = Date.now();
  const now = new Date();
  const startMs = now.getTime();
  const endMs = startMs + WINDOW_DAYS * 24 * 60 * 60_000;
  const todayET = etDateString(now);
  const days = Array.from({ length: WINDOW_DAYS + RECENT_DAYS + 2 }, (_, index) =>
    addDays(todayET, index - RECENT_DAYS),
  );
  const rangeStart = compactDate(addDays(todayET, -RECENT_DAYS));
  const rangeEnd = compactDate(addDays(todayET, WINDOW_DAYS + 1));
  const nearDate = addDays(todayET, 1);

  /** @type {{ league: League, url: string, ttl: number }[]} */
  const tasks = [];
  for (const league of LEAGUES) {
    if (league.key === 'fphl') {
      // FPHL is not on ESPN. Its official stats site runs on Digitallyshift.
      tasks.push({ league, url: 'fphl:official-feed', ttl: FPHL_TTL_MS, source: 'fphl' });
    } else if (league.mode === 'range') {
      tasks.push({
        league,
        url: `${ESPN}/${league.sport}/${league.slug}/scoreboard?dates=${rangeStart}-${rangeEnd}`,
        ttl: 60_000,
      });
    } else {
      for (const day of days) {
        const isPast = day < todayET;
        tasks.push({
          league,
          url: `${ESPN}/${league.sport}/${league.slug}/scoreboard?dates=${compactDate(day)}`,
          ttl: isPast ? 5 * 60_000 : day <= nearDate ? 25_000 : 5 * 60_000,
        });
      }
    }
  }

  let requestsOk = 0;
  let requestsFailed = 0;

  const results = await mapLimit(tasks, 14, async (task) => {
    try {
      const data =
        task.source === 'fphl'
          ? await fetchFphlFeed(addDays(todayET, WINDOW_DAYS))
          : await fetchCached(task.url, task.ttl);
      requestsOk += 1;
      return { task, data };
    } catch {
      requestsFailed += 1;
      return { task, data: null };
    }
  });

  const games = [];
  const seen = new Set();

  for (const result of results) {
    if (result.task.source === 'fphl') {
      for (const entry of result.data?.entries || []) {
        const game = normalizeFphlGame(entry, result.task.league, startMs, endMs);
        if (!game || seen.has(game.id)) continue;
        seen.add(game.id);
        games.push(game);
      }
      continue;
    }
    const events = result.data?.events;
    if (!Array.isArray(events)) continue;
    for (const event of events) {
      const game = normalizeEvent(event, result.task.league, now, startMs, endMs);
      if (!game || seen.has(game.id)) continue;
      seen.add(game.id);
      games.push(game);
    }
  }

  // Live games first, then by start time. Final ordering per day happens in the UI.
  games.sort((a, b) => {
    const aLive = a.status.state === 'in' ? 0 : 1;
    const bLive = b.status.state === 'in' ? 0 : 1;
    if (aLive !== bLive) return aLive - bLive;
    return new Date(a.start).getTime() - new Date(b.start).getTime();
  });

  const sportCounts = {};
  const leaguesWithEvents = new Set();
  let liveCount = 0;
  let freeCount = 0;
  let checkCount = 0;
  let officialCount = 0;

  for (const game of games) {
    sportCounts[game.sport] = (sportCounts[game.sport] || 0) + 1;
    leaguesWithEvents.add(game.leagueSlug);
    if (game.status.state === 'in') liveCount += 1;
    if (game.watch.status === 'free') freeCount += 1;
    else if (game.watch.status === 'check') checkCount += 1;
    else officialCount += 1;
  }

  // Drop cache entries that are no longer needed so memory stays small.
  if (responseCache.size > 900) {
    for (const [url, entry] of responseCache) {
      if (entry.expiresAt < Date.now() - 10 * 60_000) responseCache.delete(url);
    }
  }

  const finishedAt = new Date();
  return {
    games,
    meta: {
      generatedAt: finishedAt.toISOString(),
      lastScanAt: finishedAt.toISOString(),
      nextScanAt: new Date(finishedAt.getTime() + SCAN_INTERVAL_MS).toISOString(),
      scanIntervalMs: SCAN_INTERVAL_MS,
      windowStart: now.toISOString(),
      windowEnd: new Date(endMs).toISOString(),
      windowDays: WINDOW_DAYS,
      liveCount,
      freeCount,
      checkCount,
      officialCount,
      upcomingCount: games.length,
      leaguesScanned: LEAGUES.length,
      leaguesWithEvents: leaguesWithEvents.size,
      sportCounts,
      requestsTotal: tasks.length,
      requestsOk,
      requestsFailed,
      scanMs: finishedAt.getTime() - startedAt,
    },
  };
}

// ---------------------------------------------------------------------------
// Background scanner. The browser only reads the latest snapshot.
// ---------------------------------------------------------------------------
let snapshot = null;
let refreshPromise = null;
let lastRefreshStarted = 0;

async function refreshSnapshot() {
  if (refreshPromise) return refreshPromise;
  lastRefreshStarted = Date.now();
  refreshPromise = (async () => {
    try {
      const next = await buildSnapshot();
      const nothingWorked = next.meta.requestsOk === 0;
      if (nothingWorked && snapshot?.games?.length) {
        snapshot = {
          ...snapshot,
          meta: {
            ...snapshot.meta,
            generatedAt: new Date().toISOString(),
            lastScanAt: new Date().toISOString(),
            nextScanAt: new Date(Date.now() + SCAN_INTERVAL_MS).toISOString(),
            requestsOk: 0,
            requestsFailed: next.meta.requestsFailed,
            scanWarning: 'The live feed is slow to answer. Showing the last known schedule.',
          },
        };
      } else {
        snapshot = next;
      }
      console.log(
        `[scan] ${next.games.length} games | ${next.meta.liveCount} live | ${next.meta.freeCount} free streams | ${next.meta.requestsFailed} failed requests | ${next.meta.scanMs}ms`,
      );
    } catch (error) {
      console.error('[scan] failed:', error?.message || error);
      if (!snapshot) throw error;
      snapshot = {
        ...snapshot,
        meta: {
          ...snapshot.meta,
          generatedAt: new Date().toISOString(),
          lastScanAt: new Date().toISOString(),
          nextScanAt: new Date(Date.now() + SCAN_INTERVAL_MS).toISOString(),
          scanWarning: 'The live feed is slow to answer. Showing the last known schedule.',
        },
      };
    } finally {
      refreshPromise = null;
    }
    return snapshot;
  })();
  return refreshPromise;
}

// ---------------------------------------------------------------------------
// HTTP server
// ---------------------------------------------------------------------------
const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);
app.use(compression());
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

// Accounts and favorites. MongoDB Atlas is used when MONGODB_URI is set.
// Without it, accounts are saved to a local file on this server only.
const authStore = await createAuthStore({
  mongoUri: process.env.MONGODB_URI,
  mongoDb: (process.env.MONGODB_DB || 'openplay').trim(),
  dataFile: process.env.ACCOUNTS_FILE ? path.resolve(process.env.ACCOUNTS_FILE) : undefined,
  isProd: IS_PROD,
});

const ADSENSE_CLIENT_PATTERN = /^ca-pub-\d{10,20}$/;
const ADSENSE_SLOT_PATTERN = /^\d{6,20}$/;

function adsConfig() {
  const clientRaw = (process.env.ADSENSE_CLIENT || '').trim();
  const client = ADSENSE_CLIENT_PATTERN.test(clientRaw) ? clientRaw : '';
  const slot = (value) => {
    const id = (value || '').trim();
    return ADSENSE_SLOT_PATTERN.test(id) ? id : '';
  };
  const rectangle = slot(process.env.ADSENSE_SLOT_RECTANGLE);
  return {
    client,
    slots: {
      leaderboard: slot(process.env.ADSENSE_SLOT_LEADERBOARD),
      rectangle,
      feed: slot(process.env.ADSENSE_SLOT_FEED),
      window: slot(process.env.ADSENSE_SLOT_WINDOW) || rectangle,
    },
  };
}

app.get('/api/config', (_req, res) => {
  res.set('Cache-Control', 'no-store');
  res.json({ ads: adsConfig() });
});

app.use('/api/auth', createAuthRouter(authStore));

// Build the /api/games reply once per scan, not once per request. The bytes
// stay the same until the next snapshot, so repeated polls cost almost no CPU.
let snapshotPayload = null;

function getSnapshotPayload() {
  if (!snapshotPayload || snapshotPayload.snapshot !== snapshot) {
    const json = Buffer.from(JSON.stringify(snapshot), 'utf8');
    snapshotPayload = { snapshot, json, gzip: zlib.gzipSync(json) };
  }
  return snapshotPayload;
}

app.get('/api/games', async (req, res) => {
  try {
    if (!snapshot) {
      await refreshSnapshot();
    } else if (!refreshPromise && Date.now() - lastRefreshStarted >= SCAN_INTERVAL_MS) {
      void refreshSnapshot();
    }
    if (!snapshot) {
      res.status(503).json({ error: 'The schedule is still loading. Please try again.' });
      return;
    }
    const payload = getSnapshotPayload();
    const useGzip = /\bgzip\b/.test(String(req.headers['accept-encoding'] || ''));
    const body = useGzip ? payload.gzip : payload.json;
    res.set('Cache-Control', 'no-store');
    res.set('Content-Type', 'application/json; charset=utf-8');
    res.set('Content-Length', String(body.length));
    res.set('Vary', 'Accept-Encoding');
    if (useGzip) res.set('Content-Encoding', 'gzip');
    res.end(body);
  } catch (error) {
    console.error('[api/games]', error?.message || error);
    res.status(503).json({ error: 'Could not load the sports feed. Please try again in a moment.' });
  }
});

app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'Not found' });
});

app.get('/ads.txt', (_req, res) => {
  const client = adsConfig().client;
  if (!client) {
    res.status(404).type('text/plain').send('No advertising publisher is configured.\n');
    return;
  }
  const publisher = client.replace(/^ca-/, '');
  res.type('text/plain').send(`google.com, ${publisher}, DIRECT, f08c47fec0942fa0\n`);
});

const server = http.createServer(app);

if (IS_PROD) {
  const dist = path.join(__dirname, 'dist');
  if (!fs.existsSync(dist)) {
    console.warn('[server] dist/ is missing. Run "npm run build" before "npm start".');
  }
  app.use(
    express.static(dist, {
      index: false,
      maxAge: '1h',
      setHeaders(res, filePath) {
        if (/(?:sw\.js|manifest\.webmanifest)$/.test(filePath)) {
          res.setHeader('Cache-Control', 'no-cache');
        }
      },
    }),
  );
  // Put Google's site-verification code in the real <head> so AdSense can
  // verify the site. Google's certified consent messages then load from the
  // same AdSense tag when they are enabled in AdSense Privacy & messaging.
  app.get('*', (_req, res) => {
    let html;
    try {
      html = fs.readFileSync(path.join(dist, 'index.html'), 'utf8');
    } catch {
      res.status(503).type('text/plain').send('OpenPlay is starting. Please try again.');
      return;
    }
    const client = adsConfig().client;
    if (client) {
      const injection = [
        `    <meta name="google-adsense-account" content="${client}" />`,
        `    <script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(client)}" crossorigin="anonymous" data-openplay-adsense="true"></script>`,
      ].join('\n');
      html = html.replace('</head>', `${injection}\n  </head>`);
    }
    res.set('Cache-Control', 'no-cache');
    res.type('html').send(html);
  });
} else {
  const { createServer: createViteServer } = await import('vite');
  const vite = await createViteServer({
    server: { middlewareMode: true, hmr: { server } },
    appType: 'spa',
  });
  app.use(vite.middlewares);
}

server.listen(PORT, '0.0.0.0', () => {
  console.log(`[openplay] listening on http://0.0.0.0:${PORT} (${IS_PROD ? 'production' : 'development'})`);
  void refreshSnapshot();
});

// The scanner runs about every 30 seconds. Cached future fixtures keep traffic low.
const scannerTimer = setInterval(() => {
  if (!refreshPromise && Date.now() - lastRefreshStarted >= SCAN_INTERVAL_MS) {
    void refreshSnapshot();
  }
}, 10_000);
scannerTimer.unref?.();

import type { Game, SportKey } from './types';

const pad = (value: number) => String(value).padStart(2, '0');

export function localDateKey(value: string | Date): string {
  const date = typeof value === 'string' ? new Date(value) : value;
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function parseDateKey(key: string): Date {
  const [year, month, day] = key.split('-').map(Number);
  return new Date(year, month - 1, day, 12, 0, 0, 0);
}

export function gameDayKey(game: Game, now: Date): string {
  // A live multi-day event or a late game belongs with today's games.
  if (game.status.state === 'in') return localDateKey(now);
  return localDateKey(game.start);
}

export function dayHeadline(key: string, now: Date): string {
  const todayKey = localDateKey(now);
  const tomorrowKey = localDateKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 12));
  const date = parseDateKey(key);
  const weekday = date.toLocaleDateString(undefined, { weekday: 'long' });
  const month = date.toLocaleDateString(undefined, { month: 'short' });
  const day = date.getDate();
  if (key === todayKey) return `Today · ${weekday}, ${month} ${day}`;
  if (key === tomorrowKey) return `Tomorrow · ${weekday}, ${month} ${day}`;
  return `${weekday} · ${month} ${day}`;
}

export function dayChipLabel(key: string, now: Date): string {
  const todayKey = localDateKey(now);
  const tomorrowKey = localDateKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 12));
  const date = parseDateKey(key);
  const short = date.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
  if (key === todayKey) return `Today · ${short}`;
  if (key === tomorrowKey) return `Tomorrow · ${short}`;
  return short;
}

export function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
}

export function formatDateLong(iso: string): string {
  return new Date(iso).toLocaleString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    timeZoneName: 'short',
  });
}

export function formatEventRange(startIso: string, endIso: string | null): string {
  if (!endIso) return formatDateLong(startIso);
  const start = new Date(startIso);
  const end = new Date(endIso);
  if (localDateKey(start) === localDateKey(end)) return formatDateLong(startIso);
  const startDate = start.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  const endDate = end.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
  return `${startDate} – ${endDate}`;
}

export function timezoneLabel(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone.replaceAll('_', ' ');
  } catch {
    return 'your local time';
  }
}

export function relativeStart(iso: string, nowMs: number): string {
  const diff = new Date(iso).getTime() - nowMs;
  if (diff <= 0) return 'Starting soon';
  const totalMinutes = Math.max(1, Math.round(diff / 60_000));
  if (totalMinutes < 60) return `in ${totalMinutes}m`;
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (hours < 24) return minutes ? `in ${hours}h ${minutes}m` : `in ${hours}h`;
  const days = Math.floor(hours / 24);
  const restHours = hours % 24;
  return restHours ? `in ${days}d ${restHours}h` : `in ${days}d`;
}

export function formatCountdown(msRemaining: number): string {
  const totalSeconds = Math.max(0, Math.floor(msRemaining / 1000));
  const days = Math.floor(totalSeconds / 86_400);
  const hours = Math.floor((totalSeconds % 86_400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  if (days > 0) return `${days}d ${pad(hours)}h ${pad(minutes)}m`;
  if (hours > 0) return `${pad(hours)}h ${pad(minutes)}m ${pad(seconds)}s`;
  return `${pad(minutes)}m ${pad(seconds)}s`;
}

export function formatLiveDetail(game: Game): string {
  const { period, clock, shortDetail } = game.status;
  const periodNumber = period ? Number(period) : 0;
  const cleanClock = clock && clock !== '0:00' ? clock : null;

  if (periodNumber > 0 && cleanClock) {
    if (game.sport === 'soccer') {
      if (periodNumber === 1) return `${cleanClock} · 1st half`;
      if (periodNumber === 2) return `${cleanClock} · 2nd half`;
      return cleanClock;
    }
    if (game.sport === 'hockey') return `P${periodNumber} · ${cleanClock}`;
    if (game.sport === 'basketball' || game.sport === 'football') return `Q${periodNumber} · ${cleanClock}`;
    if (game.sport === 'baseball') return `Inning ${periodNumber}`;
    return cleanClock;
  }
  if (cleanClock) return cleanClock;
  if (periodNumber > 0 && game.sport === 'baseball') return periodNumber > 9 ? `Extra innings` : `Inning ${periodNumber}`;
  if (shortDetail && !/^live$/i.test(shortDetail.trim())) return shortDetail.replace(/^LIVE\s*[-·]?\s*/i, '');
  return 'In progress';
}

export function initials(name: string): string {
  const parts = name
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 3).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function hexToRgba(hex: string | null | undefined, alpha: number): string {
  if (!hex || !/^[0-9a-f]{6}$/i.test(hex)) return `rgba(216, 255, 62, ${alpha})`;
  const value = Number.parseInt(hex, 16);
  const r = (value >> 16) & 255;
  const g = (value >> 8) & 255;
  const b = value & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

const SEARCH_FILLER = new Set([
  'a',
  'an',
  'and',
  'any',
  'are',
  'at',
  'available',
  'couple',
  'day',
  'days',
  'earlier',
  'find',
  'for',
  'free',
  'game',
  'games',
  'in',
  'is',
  'last',
  'live',
  'match',
  'matches',
  'now',
  'of',
  'on',
  'past',
  'play',
  'played',
  'playing',
  'recent',
  'result',
  'results',
  'schedule',
  'score',
  'scores',
  'see',
  'stream',
  'streaming',
  'streams',
  'team',
  'teams',
  'the',
  'to',
  'today',
  'tonight',
  'tv',
  'upcoming',
  'v',
  'versus',
  'vs',
  'watch',
  'watching',
  'what',
  'whats',
]);

const SPORT_WORDS: Record<string, SportKey> = {
  baseball: 'baseball',
  basketball: 'basketball',
  football: 'football',
  golf: 'golf',
  hockey: 'hockey',
  hoops: 'basketball',
  lacrosse: 'lacrosse',
  mma: 'mma',
  motorsport: 'racing',
  racing: 'racing',
  soccer: 'soccer',
  tennis: 'tennis',
  volleyball: 'volleyball',
};

export interface ParsedSearch {
  tokens: string[];
  sport: SportKey | null;
  wantsFree: boolean;
  wantsLive: boolean;
}

/**
 * Turn a search like "live hockey games" into a sport filter and real search
 * words. Filler words such as "games" and "watch" are ignored.
 */
export function parseSearchQuery(query: string): ParsedSearch {
  const base = query
    .toLowerCase()
    .replace(/[’']/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
  if (!base) return { tokens: [], sport: null, wantsFree: false, wantsLive: false };

  const baseWords = base.split(/\s+/).filter(Boolean);
  const wantsFree = baseWords.some((word) => ['free', 'stream', 'streams', 'streaming'].includes(word));
  const wantsLive = baseWords.some((word) => ['live', 'now', 'tonight'].includes(word));

  const normalized = base
    .replace(/\bice\s*hockey\b/g, 'hockey')
    .replace(/\bformula\s+one\b/g, 'formula 1');
  const parts = normalized.split(/\s+/).filter(Boolean);
  let sport: SportKey | null = null;
  const tokens: string[] = [];

  for (const part of parts) {
    if (SPORT_WORDS[part]) {
      if (!sport) sport = SPORT_WORDS[part];
      continue;
    }
    if (SEARCH_FILLER.has(part)) continue;
    if (part === 'f1') {
      tokens.push('formula', '1');
      continue;
    }
    tokens.push(part);
  }

  return { tokens: [...new Set(tokens)], sport, wantsFree, wantsLive };
}

export function searchTokens(query: string): string[] {
  return parseSearchQuery(query).tokens;
}

// Search text is built here instead of arriving in the games feed, which keeps
// the feed small. The fields and order match the server-side version.
export function gameSearchText(game: Game): string {
  return [
    game.title,
    game.league,
    game.leagueName,
    game.sportLabel,
    game.home?.name,
    game.home?.abbr,
    game.away?.name,
    game.away?.abbr,
    game.venue,
    game.location,
    (game.broadcasts || []).slice(0, 6).join(' '),
    ...(game.participants || []),
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();
}

function icsEscape(value: string): string {
  return value.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/,/g, '\\,').replace(/;/g, '\\;');
}

function icsDate(date: Date): string {
  return date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
}

export function downloadCalendar(game: Game): void {
  const start = new Date(game.start);
  const end = new Date(start.getTime() + 2 * 60 * 60_000);
  const slug = game.title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 48);
  const description = [
    `${game.leagueName} · ${game.sportLabel}`,
    game.watch.label,
    game.watch.summary,
    `Official options: ${game.link}`,
    'Added from OpenPlay. Free viewing options depend on your country.',
  ].join('\n');

  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//OpenPlay//Free Sports Guide//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${icsEscape(game.id)}@openplay`,
    `DTSTAMP:${icsDate(new Date())}`,
    `DTSTART:${icsDate(start)}`,
    `DTEND:${icsDate(end)}`,
    `SUMMARY:${icsEscape(`${game.title} — ${game.league}`)}`,
    `DESCRIPTION:${icsEscape(description)}`,
    `URL:${game.link}`,
    `LOCATION:${icsEscape(game.venue || '')}`,
    'BEGIN:VALARM',
    'TRIGGER:-PT15M',
    'ACTION:DISPLAY',
    'DESCRIPTION:OpenPlay game reminder',
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ];

  const blob = new Blob([lines.join('\r\n')], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `openplay-${slug || 'game'}.ics`;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export type ShareResult = 'copied' | 'shared' | 'cancelled' | 'failed';

export async function shareGame(game: Game): Promise<ShareResult> {
  const url = new URL(window.location.href);
  url.searchParams.set('game', game.id);
  url.hash = '';
  const shareUrl = url.toString();
  const text = `${game.title} (${game.league}) on OpenPlay`;

  const isTouchDevice = /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent);
  if (isTouchDevice && typeof navigator.share === 'function') {
    try {
      await navigator.share({ title: text, text, url: shareUrl });
      return 'shared';
    } catch (error) {
      if ((error as Error).name === 'AbortError') return 'cancelled';
    }
  }

  try {
    await navigator.clipboard.writeText(shareUrl);
    return 'copied';
  } catch {
    try {
      const field = document.createElement('textarea');
      field.value = shareUrl;
      field.setAttribute('readonly', '');
      field.style.position = 'fixed';
      field.style.opacity = '0';
      document.body.appendChild(field);
      field.select();
      const ok = document.execCommand('copy');
      field.remove();
      return ok ? 'copied' : 'failed';
    } catch {
      return 'failed';
    }
  }
}

export type SportKey =
  | 'soccer'
  | 'football'
  | 'basketball'
  | 'hockey'
  | 'baseball'
  | 'volleyball'
  | 'lacrosse'
  | 'tennis'
  | 'golf'
  | 'mma'
  | 'racing';

export type CategoryKey = 'all' | SportKey;

export type WatchStatus = 'free' | 'check' | 'official';

export type WatchKind =
  | 'free_match'
  | 'free_check'
  | 'free_explore'
  | 'highlights'
  | 'listen'
  | 'official';

export interface Team {
  name: string;
  shortName: string;
  abbr: string;
  logo: string | null;
  color: string | null;
  record: string | null;
  score: string | null;
  winner: boolean;
}

export interface WatchOption {
  label: string;
  url: string;
  kind: WatchKind;
  region?: string;
  note: string;
}

export interface WatchInfo {
  status: WatchStatus;
  label: string;
  badge: string;
  summary: string;
  primary: WatchOption;
  options: WatchOption[];
}

export interface GameStatus {
  state: 'pre' | 'in' | 'post';
  detail: string;
  shortDetail: string;
  clock: string | null;
  period: string | null;
}

export interface Game {
  id: string;
  eventId: string;
  sport: SportKey;
  sportLabel: string;
  league: string;
  leagueName: string;
  leagueSlug: string;
  kind: 'match' | 'event';
  title: string;
  start: string;
  end: string | null;
  status: GameStatus;
  venue: string | null;
  location: string | null;
  home: Team | null;
  away: Team | null;
  participants: string[];
  broadcasts: string[];
  link: string;
  watch: WatchInfo;
  search: string;
}

export interface Meta {
  generatedAt: string;
  lastScanAt: string;
  nextScanAt: string;
  scanIntervalMs: number;
  windowStart: string;
  windowEnd: string;
  windowDays: number;
  liveCount: number;
  freeCount: number;
  checkCount: number;
  officialCount: number;
  upcomingCount: number;
  leaguesScanned: number;
  leaguesWithEvents: number;
  sportCounts: Record<string, number>;
  requestsTotal: number;
  requestsOk: number;
  requestsFailed: number;
  scanMs: number;
  scanWarning?: string;
}

export interface GamesResponse {
  games: Game[];
  meta: Meta;
}

export interface AdsConfig {
  client: string;
  slots: {
    leaderboard: string;
    rectangle: string;
    feed: string;
    window: string;
  };
}

export interface AppConfig {
  ads: AdsConfig;
}

export type AdVariant = 'leaderboard' | 'rectangle' | 'feed' | 'window';

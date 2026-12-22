import {
  useCallback,
  useDeferredValue,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
} from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  ChevronDown,
  LoaderCircle,
  Radar,
  RefreshCw,
  SearchX,
  Tv,
} from 'lucide-react';
import { AdsContext, EMPTY_ADS } from './ads';
import { AccountApiError, saveFavoritesToAccount, useAccount, type AccountUser, type SyncState } from './auth';
import { AdSlot } from './components/AdSlot';
import { AuthModal } from './components/AuthModal';
import { FavoritesSection } from './components/FavoritesSection';
import { FreeTvGuide } from './components/FreeTvGuide';
import { GameCard } from './components/GameCard';
import { Header } from './components/Header';
import { Hero } from './components/Hero';
import { HighlightsGuide } from './components/HighlightsGuide';
import { LiveRail } from './components/LiveRail';
import { MatchWindow } from './components/MatchWindow';
import { SearchResults, type HistoryState, type SearchTab } from './components/SearchResults';
import { SiteFooter } from './components/SiteFooter';
import { SportIcon } from './components/SportIcon';
import { Toolbar } from './components/Toolbar';
import { TvLounge } from './components/TvLounge';
import { CATEGORIES, FREE_GUIDE_BY_ID, SIDEBAR_FREE_IDS, SPORT_COLORS } from './data';
import { mergeFavoriteLists, useFavorites, type FavoriteTeam } from './favorites';
import { usePwaInstall } from './pwa';
import type { AdsConfig, AppConfig, CategoryKey, Game, GamesResponse, Team } from './types';
import { dayHeadline, gameDayKey, gameSearchText, localDateKey, parseSearchQuery } from './utils';

const PAGE_SIZE = 12;
const POLL_INTERVAL_MS = 120_000;
const CLOCK_INTERVAL_MS = 30_000;

type RenderItem =
  | { type: 'day'; dayKey: string }
  | { type: 'ad' }
  | { type: 'game'; game: Game };

function scrollToGames() {
  const target = document.getElementById('games');
  if (!target) return;
  const top = target.getBoundingClientRect().top + window.scrollY - 76;
  window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
}

function EmptyState({
  category,
  query,
  freeOnly,
  day,
  windowDays,
  onReset,
}: {
  category: CategoryKey;
  query: string;
  freeOnly: boolean;
  day: string;
  windowDays: number;
  onReset: () => void;
}) {
  const label = CATEGORIES.find((item) => item.key === category)?.label || '';
  const onlyCategory = category !== 'all' && !query.trim() && !freeOnly && day === 'all';

  return (
    <div className="empty-state">
      <span className="empty-icon">
        <SearchX size={28} aria-hidden="true" />
      </span>
      <h3>
        {onlyCategory
          ? `No ${label} games in the next ${windowDays} days.`
          : 'No games match those filters.'}
      </h3>
      <p>
        {onlyCategory
          ? 'The season may be on a break, or the schedule may not be out yet. Try all sports, or search for another team or league.'
          : 'Try a different team, league or day. You can also turn off “Free options only” to see every game.'}
      </p>
      <button type="button" className="btn btn-lime" onClick={onReset}>
        {onlyCategory ? 'See all sports' : 'Clear all filters'}
      </button>
    </div>
  );
}

export default function App() {
  const [data, setData] = useState<GamesResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [slowStart, setSlowStart] = useState(false);

  const [query, setQuery] = useState(() => new URLSearchParams(window.location.search).get('q') || '');
  const deferredQuery = useDeferredValue(query);
  const [searchActive, setSearchActive] = useState(() => query.trim().length > 0);
  const [historyGames, setHistoryGames] = useState<Game[]>([]);
  const [historyTeams, setHistoryTeams] = useState<string[]>([]);
  const [historyDays, setHistoryDays] = useState(21);
  const [historyState, setHistoryState] = useState<HistoryState>('idle');
  const [category, setCategory] = useState<CategoryKey>('all');
  const [day, setDay] = useState('all');
  const [freeOnly, setFreeOnly] = useState(false);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [nowMs, setNowMs] = useState(() => Date.now());

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [selectedFallback, setSelectedFallback] = useState<Game | null>(null);
  const [loungeOpen, setLoungeOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const [ads, setAds] = useState<AdsConfig>(EMPTY_ADS);
  const [adsReady, setAdsReady] = useState(false);
  const [adsFailed, setAdsFailed] = useState(false);

  const { favorites, replaceFavorites, isFavorite, toggleFavorite, removeFavorite } = useFavorites();
  const {
    user: account,
    checking: accountChecking,
    signIn,
    register,
    signOut,
    expireSession,
  } = useAccount();
  const { canInstall, isStandalone, install } = usePwaInstall();
  const [authOpen, setAuthOpen] = useState(false);
  const [syncState, setSyncState] = useState<SyncState>('idle');

  const searchRef = useRef<HTMLInputElement>(null);
  const toastTimer = useRef<number | null>(null);
  const deepLinkDone = useRef(false);
  const favoritesRef = useRef(favorites);
  favoritesRef.current = favorites;
  const handledAccountRef = useRef<string | null>(null);
  const lastSyncedRef = useRef('');
  const syncRequestRef = useRef(0);

  const now = useMemo(() => new Date(nowMs), [nowMs]);

  // -------------------------------------------------------------------------
  // Data loading: first load waits for the scan. After that, poll quietly.
  // -------------------------------------------------------------------------
  const loadData = useCallback(async (background = false) => {
    if (!background) {
      setLoading(true);
      setError(null);
    }
    try {
      const response = await fetch('/api/games', { cache: 'no-store' });
      const payload = (await response.json().catch(() => null)) as
        | (GamesResponse & { error?: string })
        | null;
      if (!response.ok || !payload || !Array.isArray(payload.games)) {
        throw new Error(payload?.error || 'Could not load the sports feed.');
      }
      setData(payload);
      setError(null);
    } catch (loadError) {
      if (!background) {
        setError(loadError instanceof Error ? loadError.message : 'Could not load the sports feed.');
      }
    } finally {
      if (!background) setLoading(false);
    }
  }, []);

  useEffect(() => {
    let timer: number | undefined;
    const startPolling = () => {
      window.clearInterval(timer);
      timer = window.setInterval(() => void loadData(true), POLL_INTERVAL_MS);
    };
    const stopPolling = () => {
      window.clearInterval(timer);
      timer = undefined;
    };
    // Save data: do not poll while the tab is hidden. Refresh at once when the
    // visitor comes back, so scores are still fresh on screen.
    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        void loadData(true);
        startPolling();
      } else {
        stopPolling();
      }
    };

    void loadData(false);
    startPolling();
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      stopPolling();
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [loadData]);

  // A wake-up from a quiet spell can hold the first load for a while. After
  // a few seconds, tell the visitor to give it more time and keep the page open.
  const firstLoadPending = !data && !error;
  useEffect(() => {
    if (!firstLoadPending) {
      setSlowStart(false);
      return;
    }
    const timer = window.setTimeout(() => setSlowStart(true), 5_000);
    return () => window.clearTimeout(timer);
  }, [firstLoadPending]);

  useEffect(() => {
    const timer = window.setInterval(() => setNowMs(Date.now()), CLOCK_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(
    () => () => {
      if (toastTimer.current) window.clearTimeout(toastTimer.current);
    },
    [],
  );

  // -------------------------------------------------------------------------
  // Ads configuration + AdSense loader. Missing config keeps house ads visible.
  // -------------------------------------------------------------------------
  useEffect(() => {
    let cancelled = false;
    fetch('/api/config', { cache: 'no-store' })
      .then((response) => (response.ok ? response.json() : null))
      .then((config: AppConfig | null) => {
        if (!cancelled && config?.ads) setAds(config.ads);
      })
      .catch(() => {
        // Keep the default house adverts.
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!ads.client) return;
    const w = window as Window & { __openplayAdsLoaded?: boolean };
    const existing = document.querySelector<HTMLScriptElement>('script[data-openplay-adsense]');
    if (existing) {
      // Production injects the AdSense tag into the page <head> for site
      // verification. Queue pushes while it loads, and fall back to house ads
      // only if the script fails.
      const markReady = () => {
        w.__openplayAdsLoaded = true;
        setAdsReady(true);
        setAdsFailed(false);
      };
      if (w.__openplayAdsLoaded) {
        markReady();
        return;
      }
      setAdsReady(true);
      setAdsFailed(false);
      existing.addEventListener('load', markReady, { once: true });
      existing.addEventListener('error', () => { setAdsFailed(true); setAdsReady(false); }, { once: true });
      return;
    }
    const script = document.createElement('script');
    script.async = true;
    script.crossOrigin = 'anonymous';
    script.dataset.openplayAdsense = 'true';
    script.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(
      ads.client,
    )}`;
    script.onload = () => {
      w.__openplayAdsLoaded = true;
      setAdsReady(true);
      setAdsFailed(false);
    };
    script.onerror = () => {
      setAdsFailed(true);
      setAdsReady(false);
    };
    document.head.appendChild(script);
  }, [ads.client]);

  const adsValue = useMemo(
    () => ({ ads, ready: adsReady, failed: adsFailed }),
    [ads, adsReady, adsFailed],
  );

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 3400);
  }, []);

  const handleToggleFavorite = useCallback(
    (team: Team, game: Game) => {
      const added = toggleFavorite(team, game.sport, game.league);
      showToast(
        added ? `${team.name} added to favorites.` : `${team.name} removed from favorites.`,
      );
    },
    [showToast, toggleFavorite],
  );

  const handleRemoveFavorite = useCallback(
    (id: string) => {
      const team = favorites.find((item) => item.id === id);
      removeFavorite(id);
      if (team) showToast(`${team.name} removed from favorites.`);
    },
    [favorites, removeFavorite, showToast],
  );

  // -------------------------------------------------------------------------
  // Account favorites sync: local favorites stay first, then merge with the
  // account, then save changes quietly. Signing out clears this device only.
  // -------------------------------------------------------------------------
  const pushFavorites = useCallback(
    async (list: FavoriteTeam[], payload: string) => {
      const requestId = ++syncRequestRef.current;
      setSyncState('saving');
      try {
        await saveFavoritesToAccount(list);
        if (requestId !== syncRequestRef.current) return;
        lastSyncedRef.current = payload;
        setSyncState('saved');
      } catch (syncError) {
        if (requestId !== syncRequestRef.current) return;
        lastSyncedRef.current = '';
        if (syncError instanceof AccountApiError && syncError.status === 401) {
          handledAccountRef.current = null;
          expireSession();
          setSyncState('idle');
          showToast('Session expired. Sign in again to sync favorites.');
          return;
        }
        setSyncState('error');
      }
    },
    [expireSession, showToast],
  );

  const adoptAccount = useCallback(
    async (user: AccountUser) => {
      handledAccountRef.current = user.username.toLowerCase();
      const merged = mergeFavoriteLists(favoritesRef.current, user.favorites);
      replaceFavorites(merged);
      const payload = JSON.stringify(merged);
      lastSyncedRef.current = payload;
      await pushFavorites(merged, payload);
    },
    [pushFavorites, replaceFavorites],
  );

  useEffect(() => {
    if (accountChecking) return;
    if (!account) {
      handledAccountRef.current = null;
      setSyncState('idle');
      return;
    }
    const key = account.username.toLowerCase();
    if (handledAccountRef.current === key) return;
    void adoptAccount(account);
  }, [account, accountChecking, adoptAccount]);

  useEffect(() => {
    if (!account) return;
    const key = account.username.toLowerCase();
    if (handledAccountRef.current !== key) return;
    const payload = JSON.stringify(favorites);
    if (payload === lastSyncedRef.current) return;
    const timer = window.setTimeout(() => {
      void pushFavorites(favorites, payload);
    }, 500);
    return () => window.clearTimeout(timer);
  }, [favorites, account, pushFavorites]);

  useEffect(() => {
    function onOnline() {
      if (!account) return;
      const current = favoritesRef.current;
      const payload = JSON.stringify(current);
      if (payload !== lastSyncedRef.current) void pushFavorites(current, payload);
    }
    window.addEventListener('online', onOnline);
    return () => window.removeEventListener('online', onOnline);
  }, [account, pushFavorites]);

  const openAccount = useCallback(() => setAuthOpen(true), []);

  const handleSignedIn = useCallback(
    (user: AccountUser, created: boolean) => {
      handledAccountRef.current = null;
      void adoptAccount(user);
      showToast(
        created ? `Welcome, ${user.username}! Your account is ready.` : `Signed in as ${user.username}.`,
      );
    },
    [adoptAccount, showToast],
  );

  const handleSignOut = useCallback(async () => {
    syncRequestRef.current += 1;
    handledAccountRef.current = null;
    lastSyncedRef.current = '';
    setSyncState('idle');
    await signOut();
    replaceFavorites([]);
    showToast('Signed out. Your favorites stay in your account.');
  }, [replaceFavorites, showToast, signOut]);

  const handleInstall = useCallback(async () => {
    const outcome = await install();
    if (outcome === 'accepted') {
      showToast('OpenPlay is installing on your device.');
    } else if (outcome === 'unavailable') {
      showToast('Open your browser menu and choose Install app. On iPhone, use Share → Add to Home Screen.');
    }
  }, [install, showToast]);

  const handleManageFavorites = useCallback(() => {
    setAuthOpen(false);
    window.setTimeout(() => {
      document.getElementById('favorites')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 80);
  }, []);

  // -------------------------------------------------------------------------
  // Window controls + deep links
  // -------------------------------------------------------------------------
  const openGame = useCallback((game: Game) => {
    setSelectedId(game.id);
    setSelectedFallback(game);
    setLoungeOpen(false);
    const url = new URL(window.location.href);
    url.searchParams.set('game', game.id);
    window.history.replaceState({}, '', url);
  }, []);

  const closeGame = useCallback(() => {
    setSelectedId(null);
    setSelectedFallback(null);
    const url = new URL(window.location.href);
    url.searchParams.delete('game');
    window.history.replaceState({}, '', url);
  }, []);

  const openLounge = useCallback(() => {
    setSelectedId(null);
    setSelectedFallback(null);
    setLoungeOpen(true);
    const url = new URL(window.location.href);
    url.searchParams.delete('game');
    window.history.replaceState({}, '', url);
  }, []);

  const closeLounge = useCallback(() => setLoungeOpen(false), []);

  useEffect(() => {
    if (!data || deepLinkDone.current) return;
    deepLinkDone.current = true;
    const gameId = new URLSearchParams(window.location.search).get('game');
    if (!gameId) return;
    const found = data.games.find((game) => game.id === gameId);
    if (found) {
      setSelectedId(found.id);
      setSelectedFallback(found);
    } else {
      showToast('That game is no longer in the current schedule.');
      const url = new URL(window.location.href);
      url.searchParams.delete('game');
      window.history.replaceState({}, '', url);
    }
  }, [data, showToast]);

  // "/" jumps to search from anywhere on the page (when no window is open).
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== '/' || event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (selectedId || loungeOpen) return;
      event.preventDefault();
      searchRef.current?.focus({ preventScroll: true });
      searchRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedId, loungeOpen]);

  // -------------------------------------------------------------------------
  // Filtering
  // -------------------------------------------------------------------------
  const games = useMemo(
    () => (data?.games ?? []).map((game) => ({ ...game, search: gameSearchText(game) })),
    [data],
  );
  const parsedQuery = useMemo(() => parseSearchQuery(deferredQuery), [deferredQuery]);
  const hasSearchIntent = parsedQuery.tokens.length > 0 || parsedQuery.sport !== null;
  const searchMode = searchActive && query.trim().length > 0;
  const preferredSearchTab: SearchTab = parsedQuery.wantsFree
    ? 'free'
    : parsedQuery.wantsLive
      ? 'live'
      : 'all';

  const searchFiltered = useMemo(() => {
    if (!hasSearchIntent) return games;
    return games.filter(
      (game) =>
        (!parsedQuery.sport || game.sport === parsedQuery.sport) &&
        parsedQuery.tokens.every((token) => game.search.includes(token)),
    );
  }, [games, hasSearchIntent, parsedQuery]);

  // Past games for the current search (last 3 weeks), loaded only while the
  // search view is open. One request per search, cached on the server.
  const trimmedSearch = deferredQuery.trim();
  useEffect(() => {
    if (!searchMode || trimmedSearch.length < 2) {
      setHistoryGames([]);
      setHistoryTeams([]);
      setHistoryState('idle');
      return;
    }
    const controller = new AbortController();
    setHistoryState('loading');
    const timer = window.setTimeout(() => {
      fetch(`/api/history?q=${encodeURIComponent(trimmedSearch)}`, {
        signal: controller.signal,
        cache: 'no-store',
      })
        .then(async (response) => {
          const payload = (await response.json().catch(() => null)) as
            | { games?: Game[]; teams?: string[]; historyDays?: number }
            | null;
          if (!response.ok || !payload || !Array.isArray(payload.games)) {
            throw new Error('Past games did not load.');
          }
          setHistoryGames(payload.games);
          setHistoryTeams(Array.isArray(payload.teams) ? payload.teams : []);
          if (typeof payload.historyDays === 'number' && payload.historyDays > 0) {
            setHistoryDays(payload.historyDays);
          }
          setHistoryState('done');
        })
        .catch(() => {
          if (controller.signal.aborted) return;
          setHistoryGames([]);
          setHistoryTeams([]);
          setHistoryState('error');
        });
    }, 350);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [searchMode, trimmedSearch]);

  const historyWithSearch = useMemo(
    () => historyGames.map((game) => ({ ...game, search: gameSearchText(game) })),
    [historyGames],
  );

  const earlierGames = useMemo(() => {
    if (!searchMode) return [];
    const seen = new Set(games.map((game) => game.id));
    return historyWithSearch.filter(
      (game) =>
        game.status.state === 'post' &&
        !seen.has(game.id) &&
        (!parsedQuery.sport || game.sport === parsedQuery.sport) &&
        parsedQuery.tokens.every((token) => game.search.includes(token)),
    );
  }, [historyWithSearch, games, searchMode, parsedQuery]);

  // Top matches for the search box. Live games come first, then free upcoming
  // games, recent finals and other upcoming games.
  const searchMatches = useMemo(() => {
    if (!deferredQuery.trim()) return [];
    const rank = (game: Game) => {
      if (game.status.state === 'in') return 0;
      if (game.status.state === 'pre' && (game.watch.status === 'free' || game.watch.status === 'check')) {
        return 1;
      }
      if (game.status.state === 'post') return 2;
      return 3;
    };
    return [...searchFiltered]
      .sort((a, b) => {
        const rankDiff = rank(a) - rank(b);
        if (rankDiff !== 0) return rankDiff;
        if (a.status.state === 'post' && b.status.state === 'post') {
          return new Date(b.start).getTime() - new Date(a.start).getTime();
        }
        return new Date(a.start).getTime() - new Date(b.start).getTime();
      })
      .slice(0, 5);
  }, [searchFiltered, deferredQuery]);

  const dayKeys = useMemo(() => {
    const keys = new Set<string>();
    for (const game of games) keys.add(gameDayKey(game, now));
    const todayKey = localDateKey(now);
    return [...keys].sort((a, b) => {
      const aPast = a < todayKey;
      const bPast = b < todayKey;
      if (aPast !== bPast) return aPast ? 1 : -1;
      return aPast ? b.localeCompare(a) : a.localeCompare(b);
    });
  }, [games, now]);

  useEffect(() => {
    if (day !== 'all' && dayKeys.length > 0 && !dayKeys.includes(day)) setDay('all');
  }, [day, dayKeys]);

  const contextFiltered = useMemo(
    () =>
      searchFiltered.filter(
        (game) =>
          (day === 'all' || gameDayKey(game, now) === day) &&
          (!freeOnly || game.watch.status !== 'official'),
      ),
    [searchFiltered, day, freeOnly, now],
  );

  const counts = useMemo(() => {
    const next: Record<string, number> = { all: contextFiltered.length };
    for (const item of CATEGORIES) {
      if (item.key === 'all') continue;
      next[item.key] = contextFiltered.filter((game) => game.sport === item.key).length;
    }
    return next as Record<CategoryKey, number>;
  }, [contextFiltered]);

  const sorted = useMemo(
    () =>
      contextFiltered
        .filter((game) => category === 'all' || game.sport === category)
        .sort((a, b) => {
          const phase = (game: Game) =>
            game.status.state === 'in' ? 0 : game.status.state === 'pre' ? 1 : 2;
          const phaseDiff = phase(a) - phase(b);
          if (phaseDiff !== 0) return phaseDiff;
          if (a.status.state === 'post') {
            return new Date(b.start).getTime() - new Date(a.start).getTime();
          }
          const dayA = gameDayKey(a, now);
          const dayB = gameDayKey(b, now);
          if (dayA !== dayB) return dayA.localeCompare(dayB);
          const liveDiff = (a.status.state === 'in' ? 0 : 1) - (b.status.state === 'in' ? 0 : 1);
          if (liveDiff !== 0) return liveDiff;
          return new Date(a.start).getTime() - new Date(b.start).getTime();
        }),
    [contextFiltered, category, now],
  );

  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [deferredQuery, category, day, freeOnly]);

  const liveGames = useMemo(
    () =>
      games
        .filter((game) => game.status.state === 'in')
        .sort((a, b) => new Date(a.start).getTime() - new Date(b.start).getTime()),
    [games],
  );

  const nextUp = useMemo(
    () =>
      games
        .filter((game) => game.status.state === 'pre' && new Date(game.start).getTime() > nowMs - 60_000)
        .sort((a, b) => new Date(a.start).getTime() - new Date(b.start).getTime())[0] ?? null,
    [games, nowMs],
  );

  const visibleGames = useMemo(() => sorted.slice(0, visibleCount), [sorted, visibleCount]);
  const remaining = Math.max(0, sorted.length - visibleCount);

  const dayCounts = useMemo(() => {
    const next: Record<string, number> = {};
    for (const game of sorted) {
      const key = gameDayKey(game, now);
      next[key] = (next[key] ?? 0) + 1;
    }
    return next;
  }, [sorted, now]);

  const renderItems = useMemo<RenderItem[]>(() => {
    const items: RenderItem[] = [];
    let lastDay = '';
    let rendered = 0;
    let adPlaced = false;

    for (const game of visibleGames) {
      const dayKey = gameDayKey(game, now);
      if (dayKey !== lastDay) {
        items.push({ type: 'day', dayKey });
        lastDay = dayKey;
      }
      if (!adPlaced && rendered === 6) {
        items.push({ type: 'ad' });
        adPlaced = true;
      }
      items.push({ type: 'game', game });
      rendered += 1;
    }
    if (!adPlaced && rendered === 6) items.push({ type: 'ad' });
    return items;
  }, [visibleGames, now]);

  const activeGame = useMemo(() => {
    if (!selectedId) return null;
    return data?.games.find((game) => game.id === selectedId) ?? selectedFallback;
  }, [selectedId, selectedFallback, data]);

  // -------------------------------------------------------------------------
  // Filter actions
  // -------------------------------------------------------------------------
  const resetFilters = useCallback(() => {
    setQuery('');
    setCategory('all');
    setDay('all');
    setFreeOnly(false);
  }, []);

  const setSearchParam = useCallback((value: string | null) => {
    const url = new URL(window.location.href);
    if (value) url.searchParams.set('q', value);
    else url.searchParams.delete('q');
    window.history.replaceState({}, '', url);
  }, []);

  const handleQueryChange = useCallback(
    (value: string) => {
      setQuery(value);
      if (!value.trim()) {
        setSearchActive(false);
        setSearchParam(null);
      } else if (searchActive) {
        // Keep the shared link in step while the visitor refines a search.
        setSearchParam(value.trim());
      }
    },
    [searchActive, setSearchParam],
  );

  const scrollToSearchResults = useCallback(() => {
    const target = document.getElementById('search-results');
    if (!target) {
      scrollToGames();
      return;
    }
    const top = target.getBoundingClientRect().top + window.scrollY - 76;
    window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
  }, []);

  // A shared search link (/?q=...) opens straight on its results.
  const deepSearchDone = useRef(false);
  useEffect(() => {
    if (deepSearchDone.current || !data || !searchMode) return;
    deepSearchDone.current = true;
    if (new URLSearchParams(window.location.search).get('q')) {
      window.setTimeout(scrollToSearchResults, 220);
    }
  }, [data, searchMode, scrollToSearchResults]);

  const handleSearchSubmit = useCallback(() => {
    const trimmed = query.trim();
    setCategory('all');
    setDay('all');
    setFreeOnly(false);
    if (!trimmed) {
      setSearchActive(false);
      setSearchParam(null);
      window.setTimeout(scrollToGames, 140);
      return;
    }
    setSearchActive(true);
    setSearchParam(trimmed);
    window.setTimeout(scrollToSearchResults, 160);
  }, [query, scrollToSearchResults, setSearchParam]);

  const handleClearSearch = useCallback(() => setQuery(''), []);

  const handleExitSearch = useCallback(() => {
    setQuery('');
    setSearchActive(false);
    setSearchParam(null);
    setCategory('all');
    setDay('all');
    setFreeOnly(false);
    window.setTimeout(() => window.scrollTo({ top: 0, behavior: 'smooth' }), 60);
  }, [setSearchParam]);

  const handleNavigate = useCallback(
    (hash: string) => {
      if (!searchActive) return false;
      if (!['#games', '#favorites', '#live-now'].includes(hash)) return false;
      setQuery('');
      setSearchActive(false);
      setSearchParam(null);
      setCategory('all');
      setDay('all');
      setFreeOnly(false);
      window.setTimeout(() => {
        const target = document.querySelector(hash);
        if (!target) return;
        const top = target.getBoundingClientRect().top + window.scrollY - (hash === '#games' ? 76 : 90);
        window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
      }, 180);
      return true;
    },
    [searchActive, setSearchParam],
  );

  const handleQuickSearch = useCallback(
    (term: string) => {
      setQuery(term);
      setCategory('all');
      setDay('all');
      setFreeOnly(false);
      setSearchActive(true);
      setSearchParam(term);
      window.setTimeout(scrollToSearchResults, 160);
    },
    [scrollToSearchResults, setSearchParam],
  );

  const accountModal = authOpen ? (
    <AuthModal
      account={account}
      checking={accountChecking}
      syncState={syncState}
      favoriteCount={favorites.length}
      canInstall={canInstall}
      isStandalone={isStandalone}
      onInstall={() => void handleInstall()}
      onClose={() => setAuthOpen(false)}
      onSignIn={signIn}
      onRegister={register}
      onSignedIn={handleSignedIn}
      onSignOut={handleSignOut}
      onManageFavorites={handleManageFavorites}
    />
  ) : null;

  // -------------------------------------------------------------------------
  // First load / hard error
  // -------------------------------------------------------------------------
  if (!data) {
    return (
      <div className="app" id="top">
        <Header
          liveCount={0}
          onOpenLounge={() => undefined}
          accountName={account?.username ?? null}
          onOpenAccount={openAccount}
          canInstall={canInstall}
          onInstall={() => void handleInstall()}
        />
        <main className="loading-main container">
          <div className="loading-box">
            <span className="loading-orbit" aria-hidden="true">
              <Radar size={34} />
            </span>
            <span className="section-kicker">FreeFinder is on it</span>
            <h1>
              {error
                ? 'The schedule did not load.'
                : slowStart
                  ? 'Still updating scores…'
                  : 'Updating scores and games…'}
            </h1>
            <p>
              {error
                ? error
                : slowStart
                  ? 'OpenPlay can take about a minute to start and update scores after a quiet spell. Please keep this page open. Live and upcoming games will show here by themselves.'
                  : 'Checking 66 leagues and tours for live, past and upcoming games. If the site was asleep, this can take about a minute.'}
            </p>
            {error ? (
              <button type="button" className="btn btn-lime btn-lg" onClick={() => void loadData(false)}>
                <RefreshCw size={17} aria-hidden="true" /> Try again
              </button>
            ) : (
              <span className="loading-bar" aria-hidden="true">
                <i />
              </span>
            )}
            {loading && !error && <LoaderCircle className="spin loading-spin" size={18} aria-hidden="true" />}
          </div>

          <div className="skeleton-grid" aria-hidden="true">
            {Array.from({ length: 4 }, (_, index) => (
              <div className="skeleton-card" key={index}>
                <span className="skeleton-line skeleton-line--short" />
                <span className="skeleton-line skeleton-line--long" />
                <span className="skeleton-line skeleton-line--mid" />
              </div>
            ))}
          </div>
        </main>
        {accountModal}
      </div>
    );
  }

  const { meta } = data;

  return (
    <AdsContext.Provider value={adsValue}>
      <div className="app" id="top">
        <Header
          liveCount={meta.liveCount}
          onOpenLounge={openLounge}
          accountName={account?.username ?? null}
          onOpenAccount={openAccount}
          canInstall={canInstall}
          onInstall={() => void handleInstall()}
          onNavigate={handleNavigate}
        />

        <main>
          <Hero
            meta={meta}
            query={query}
            onQueryChange={handleQueryChange}
            inputRef={searchRef}
            onQuickSearch={handleQuickSearch}
            onSubmitSearch={handleSearchSubmit}
            onOpenGame={openGame}
            resultCount={query.trim() ? searchFiltered.length + earlierGames.length : null}
            suggestions={searchMatches}
            checkingPast={historyState === 'loading'}
          />

          <div className="container top-ad-wrap">
            <AdSlot variant="leaderboard" />
          </div>

          {searchMode ? (
            <SearchResults
              query={deferredQuery}
              parsed={parsedQuery}
              results={searchFiltered}
              earlier={earlierGames}
              historyState={historyState}
              historyTeams={historyTeams}
              historyDays={historyDays}
              now={now}
              preferredTab={preferredSearchTab}
              onOpen={openGame}
              onClear={handleExitSearch}
            />
          ) : (
            <>
          <LiveRail liveGames={liveGames} nextUp={nextUp} nowMs={nowMs} onOpen={openGame} />

          <FavoritesSection
            favorites={favorites}
            games={games}
            now={now}
            onRemove={handleRemoveFavorite}
            onPickTeam={handleQuickSearch}
            onOpen={openGame}
            onBrowse={scrollToGames}
          />

          <section className="schedule" id="games" aria-labelledby="schedule-title">
            <div className="container schedule-heading">
              <div className="schedule-heading-copy">
                <span className="section-kicker">
                  <span className="kicker-bar" aria-hidden="true" /> The schedule
                </span>
                <h2 id="schedule-title">Live, recent &amp; coming up</h2>
                <p>
                  Live games, finals from the last 2 days, and every game in the next{' '}
                  {meta.windowDays} days, in your local time. Click any card to open its watch window.
                </p>
              </div>
              <div className={`schedule-updated ${meta.scanWarning ? 'has-warning' : ''}`}>
                <span className="update-dot" aria-hidden="true" />
                <span>
                  {meta.scanWarning ||
                    `Updated ${new Date(meta.lastScanAt).toLocaleTimeString(undefined, {
                      hour: 'numeric',
                      minute: '2-digit',
                    })} · scores update every 2 min`}
                </span>
              </div>
            </div>

            <Toolbar
              category={category}
              onCategory={setCategory}
              counts={counts}
              day={day}
              onDay={setDay}
              dayKeys={dayKeys}
              freeOnly={freeOnly}
              onFreeOnly={setFreeOnly}
              now={now}
              resultCount={sorted.length}
              query={query}
              windowDays={meta.windowDays}
              onClearSearch={handleClearSearch}
            />

            <div className="container schedule-layout">
              <div className="schedule-main">
                {sorted.length === 0 ? (
                  <EmptyState
                    category={category}
                    query={query}
                    freeOnly={freeOnly}
                    day={day}
                    windowDays={meta.windowDays}
                    onReset={resetFilters}
                  />
                ) : (
                  <div className="games-grid">
                    {renderItems.map((item) => {
                      if (item.type === 'day') {
                        return (
                          <div className="day-head" key={`day-${item.dayKey}`}>
                            <h3>{dayHeadline(item.dayKey, now)}</h3>
                            <span>
                              {dayCounts[item.dayKey] ?? 0}{' '}
                              {(dayCounts[item.dayKey] ?? 0) === 1 ? 'game' : 'games'}
                            </span>
                            <i aria-hidden="true" />
                          </div>
                        );
                      }
                      if (item.type === 'ad') {
                        return <AdSlot variant="feed" key="feed-ad" />;
                      }
                      return (
                        <GameCard
                          key={item.game.id}
                          game={item.game}
                          now={now}
                          onOpen={openGame}
                          isFavorite={isFavorite}
                          onToggleFavorite={handleToggleFavorite}
                        />
                      );
                    })}
                  </div>
                )}

                {sorted.length > 0 && remaining > 0 && (
                  <div className="load-more-wrap">
                    <button
                      type="button"
                      className="btn btn-ghost btn-lg"
                      onClick={() => setVisibleCount((count) => count + PAGE_SIZE)}
                    >
                      Show {Math.min(PAGE_SIZE, remaining)} more {remaining === 1 ? 'game' : 'games'}
                      <ChevronDown size={17} aria-hidden="true" />
                    </button>
                    <span>
                      Showing {visibleGames.length} of {sorted.length}
                    </span>
                  </div>
                )}
                {sorted.length > PAGE_SIZE && remaining === 0 && (
                  <p className="all-shown">You have seen all {sorted.length} matching games.</p>
                )}
              </div>

              <aside className="schedule-side" aria-label="Free TV picks and advertising">
                <div className="side-sticky">
                  <AdSlot variant="rectangle" />

                  <div className="side-card">
                    <div className="side-card-head">
                      <div>
                        <span className="side-kicker">
                          <Tv size={13} aria-hidden="true" /> Free TV picks
                        </span>
                        <h3>Free to watch now</h3>
                      </div>
                      <a href="#free-tv" className="side-link">
                        All <ArrowRight size={13} aria-hidden="true" />
                      </a>
                    </div>

                    <ul className="side-picks">
                      {SIDEBAR_FREE_IDS.map((id) => {
                        const item = FREE_GUIDE_BY_ID[id];
                        if (!item) return null;
                        return (
                          <li key={id}>
                            <a
                              className="side-pick"
                              href={item.url}
                              target="_blank"
                              rel="noopener noreferrer"
                            >
                              <span
                                className="side-pick-icon"
                                style={{ '--accent': SPORT_COLORS[item.sport] } as CSSProperties}
                              >
                                <SportIcon sport={item.sport} size={17} />
                              </span>
                              <span className="side-pick-copy">
                                <b>{item.title}</b>
                                <small>
                                  {item.tag} · {item.region}
                                </small>
                              </span>
                              <ArrowUpRight className="side-pick-arrow" size={14} aria-hidden="true" />
                            </a>
                          </li>
                        );
                      })}
                    </ul>

                    <button type="button" className="side-lounge-btn" onClick={openLounge}>
                      <span className="side-lounge-icon">
                        <Tv size={19} aria-hidden="true" />
                      </span>
                      <span className="side-lounge-copy">
                        <b>Free TV lounge</b>
                        <small>Red Bull TV · live now, free</small>
                      </span>
                      <ArrowUpRight size={16} aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </aside>
            </div>
          </section>
            </>
          )}

          <FreeTvGuide onOpenLounge={openLounge} />
          <HighlightsGuide />
          <SiteFooter onNavigate={handleNavigate} />
        </main>

        {activeGame && (
          <MatchWindow
            key={activeGame.id}
            game={activeGame}
            onClose={closeGame}
            onToast={showToast}
            lastScanAt={meta.lastScanAt}
            isFavorite={isFavorite}
            onToggleFavorite={handleToggleFavorite}
          />
        )}

        {loungeOpen && <TvLounge onClose={closeLounge} />}

        {accountModal}

        {toast && (
          <div className="toast" role="status">
            <span className="toast-dot" aria-hidden="true" />
            {toast}
          </div>
        )}
      </div>
    </AdsContext.Provider>
  );
}

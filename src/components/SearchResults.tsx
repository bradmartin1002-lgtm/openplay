import { Fragment, useEffect, useMemo, useState, type CSSProperties } from 'react';
import {
  ArrowUpRight,
  ChevronDown,
  CircleCheck,
  Clapperboard,
  ExternalLink,
  Headphones,
  LoaderCircle,
  Search,
  SearchX,
  X,
  Zap,
} from 'lucide-react';
import { SPORT_COLORS, SPORT_LABELS } from '../data';
import type { Game } from '../types';
import {
  dayChipLabel,
  formatLiveDetail,
  formatTime,
  localDateKey,
  relativeStart,
  type ParsedSearch,
} from '../utils';
import { AdSlot } from './AdSlot';
import { SportIcon } from './SportIcon';
import { TeamCrest } from './TeamCrest';

export type SearchTab = 'all' | 'live' | 'free' | 'recent' | 'upcoming';
export type HistoryState = 'idle' | 'loading' | 'done' | 'error';

interface SearchResultsProps {
  query: string;
  parsed: ParsedSearch;
  results: Game[];
  earlier: Game[];
  historyState: HistoryState;
  historyTeams: string[];
  historyDays: number;
  now: Date;
  preferredTab: SearchTab;
  onOpen: (game: Game) => void;
  onClear: () => void;
}

const PAGE_SIZE = 24;
const MOBILE_PAGE_SIZE = 12;
const HIGH_SCHOOL_PATTERN = /\b(high\s*school|highschool|varsity|prep)\b/i;

function initialPageSize(): number {
  try {
    return window.matchMedia('(max-width: 760px)').matches ? MOBILE_PAGE_SIZE : PAGE_SIZE;
  } catch {
    return PAGE_SIZE;
  }
}

function isFreeToWatch(game: Game): boolean {
  return game.status.state === 'pre' && (game.watch.status === 'free' || game.watch.status === 'check');
}

function byStartAsc(a: Game, b: Game): number {
  return new Date(a.start).getTime() - new Date(b.start).getTime();
}

function watchCtaLabel(game: Game): string {
  if (game.status.state === 'post') {
    return game.watch.primary.kind === 'highlights' ? 'Watch highlights' : 'Match centre';
  }
  if (game.watch.status === 'free') return 'Watch free';
  if (game.watch.status === 'check') return 'Check free view';
  return 'Official match centre';
}

function SearchCard({ game, now, onOpen }: { game: Game; now: Date; onOpen: (game: Game) => void }) {
  const isLive = game.status.state === 'in';
  const isPost = game.status.state === 'post';
  const isMatch = game.kind === 'match' && game.home && game.away;
  const primary = game.watch.primary;
  const listen = isPost ? null : game.watch.options.find((option) => option.kind === 'listen');
  const dayKey = localDateKey(game.start);
  const whenText = isLive
    ? `Live · ${formatLiveDetail(game)}`
    : isPost
      ? `Final · ${dayChipLabel(dayKey, now)}`
      : `${formatTime(game.start)} · ${relativeStart(game.start, now.getTime())}`;

  return (
    <article
      className={`search-card ${isLive ? 'is-live' : ''} ${isPost ? 'is-final' : ''}`}
      style={{ '--accent': SPORT_COLORS[game.sport] } as CSSProperties}
    >
      <span className="search-card-accent" aria-hidden="true" />

      <header className="search-card-top">
        <span className="search-card-league">
          <SportIcon sport={game.sport} size={15} />
          <span>{game.league}</span>
          <i aria-hidden="true">/</i>
          <span className="search-card-sport">{game.sportLabel}</span>
        </span>
        {isLive ? (
          <span className="status-live">
            <span className="live-dot" aria-hidden="true" /> LIVE
          </span>
        ) : isPost ? (
          <span className="status-final">FINAL</span>
        ) : (
          <span className="card-daytag">{dayChipLabel(dayKey, now)}</span>
        )}
      </header>

      {isMatch && game.home && game.away ? (
        <div className="search-card-teams">
          {[game.home, game.away].map((team) => (
            <div className="search-card-team" key={`${team.abbr}-${team.name}`}>
              <TeamCrest team={team} />
              <span className="search-card-team-name">{team.name}</span>
              {(isLive || isPost) && <b className="search-card-score">{team.score ?? '–'}</b>}
            </div>
          ))}
        </div>
      ) : (
        <div className="search-card-event">
          <h3>{game.title}</h3>
          <p>{game.participants.length > 0 ? game.participants.join(' · ') : game.leagueName}</p>
        </div>
      )}

      <div className="search-card-meta">
        <span className="search-card-when">{whenText}</span>
        <span className={`watch-pill watch-pill--${game.watch.status}`}>{game.watch.badge}</span>
      </div>

      <div className="search-card-actions">
        <a
          className="search-watch-btn"
          href={primary.url}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`${watchCtaLabel(game)}: ${game.title} (${primary.label})`}
        >
          {isPost ? (
            <Clapperboard size={15} aria-hidden="true" />
          ) : game.watch.status === 'free' ? (
            <Zap size={15} aria-hidden="true" />
          ) : game.watch.status === 'check' ? (
            <CircleCheck size={15} aria-hidden="true" />
          ) : (
            <ExternalLink size={15} aria-hidden="true" />
          )}
          <span>{watchCtaLabel(game)}</span>
          <ArrowUpRight size={15} aria-hidden="true" />
        </a>
        <button type="button" className="search-details-btn" onClick={() => onOpen(game)}>
          Details
        </button>
        {listen && (
          <a
            className="search-listen-btn"
            href={listen.url}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Listen live: ${game.title} (${listen.label})`}
            title={listen.label}
          >
            <Headphones size={15} aria-hidden="true" />
            <span>Listen</span>
          </a>
        )}
      </div>
      <p className="search-card-source" title={primary.label}>
        {primary.label}
      </p>
    </article>
  );
}

export function SearchResults({
  query,
  parsed,
  results,
  earlier,
  historyState,
  historyTeams,
  historyDays,
  now,
  preferredTab,
  onOpen,
  onClear,
}: SearchResultsProps) {
  const live = useMemo(
    () => results.filter((game) => game.status.state === 'in').sort(byStartAsc),
    [results],
  );
  const free = useMemo(
    () =>
      results
        .filter(isFreeToWatch)
        .sort((a, b) => {
          const freeDiff = (a.watch.status === 'free' ? 0 : 1) - (b.watch.status === 'free' ? 0 : 1);
          if (freeDiff !== 0) return freeDiff;
          return byStartAsc(a, b);
        }),
    [results],
  );
  const recent = useMemo(
    () =>
      results
        .filter((game) => game.status.state === 'post')
        .sort((a, b) => new Date(b.start).getTime() - new Date(a.start).getTime()),
    [results],
  );
  const upcoming = useMemo(
    () =>
      results
        .filter((game) => game.status.state === 'pre' && !isFreeToWatch(game))
        .sort(byStartAsc),
    [results],
  );

  const counts = useMemo(
    () => ({
      all: results.length + earlier.length,
      live: live.length,
      free: free.length,
      recent: recent.length + earlier.length,
      upcoming: upcoming.length,
    }),
    [results.length, earlier.length, live.length, free.length, recent.length, upcoming.length],
  );

  const [tab, setTab] = useState<SearchTab>(() =>
    preferredTab !== 'all' && counts[preferredTab] > 0 ? preferredTab : 'all',
  );
  const [visible, setVisible] = useState(initialPageSize);

  useEffect(() => {
    setVisible(initialPageSize());
    setTab(preferredTab !== 'all' && counts[preferredTab] > 0 ? preferredTab : 'all');
    // Reset the tab only when the query changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query, preferredTab]);

  useEffect(() => {
    if (tab !== 'all' && counts[tab] === 0) setTab('all');
  }, [counts, tab]);

  const earlierTitle =
    historyTeams.length > 0
      ? `Earlier results for ${historyTeams.slice(0, 3).join(', ')}`
      : 'Earlier results';

  const sectionsByKey = useMemo(
    () => ({
      live: {
        key: 'live' as const,
        title: 'Live now',
        note: 'In play right now. Open the free view or check match details.',
        games: live,
      },
      free: {
        key: 'free' as const,
        title: 'Free to watch',
        note: 'Upcoming games with a free stream or a free TV check. Availability depends on your country.',
        games: free,
      },
      upcoming: {
        key: 'upcoming' as const,
        title: 'Upcoming games',
        note: 'No free stream confirmed yet. Open the official match centre for TV listings.',
        games: upcoming,
      },
      recent: {
        key: 'recent' as const,
        title: 'Recent finals · last 2 days',
        note: 'Finished games with final scores. Watch highlights and recaps on official channels.',
        games: recent,
      },
      earlier: {
        key: 'earlier' as const,
        title: `${earlierTitle} · last ${historyDays} days`,
        note: 'Past games with final scores, found for your search. Open a game for official recaps, highlights and radio.',
        games: earlier,
      },
    }),
    [live, free, upcoming, recent, earlier, earlierTitle, historyDays],
  );

  const sections = useMemo(() => {
    let keys: ('live' | 'free' | 'upcoming' | 'recent' | 'earlier')[];
    if (tab === 'all') keys = ['live', 'free', 'upcoming', 'recent', 'earlier'];
    else if (tab === 'recent') keys = ['recent', 'earlier'];
    else keys = [tab];
    return keys.map((key) => sectionsByKey[key]).filter((section) => section.games.length > 0);
  }, [tab, sectionsByKey]);

  const activeTotal = useMemo(
    () => sections.reduce((total, section) => total + section.games.length, 0),
    [sections],
  );

  let budget = visible;
  const visibleSections = sections
    .map((section) => {
      const slice = section.games.slice(0, Math.max(0, budget));
      budget -= slice.length;
      return { ...section, allGames: section.games, games: slice };
    })
    .filter((section) => section.games.length > 0);
  const shownTotal = visibleSections.reduce((total, section) => total + section.games.length, 0);

  const tabs: { key: SearchTab; label: string }[] = [
    { key: 'all', label: 'All' },
    { key: 'live', label: 'Live now' },
    { key: 'free', label: 'Free to watch' },
    { key: 'upcoming', label: 'Upcoming' },
    { key: 'recent', label: 'Finals' },
  ];
  const visibleTabs = tabs.filter((item) => item.key === 'all' || counts[item.key] > 0);

  const sportTitle = parsed.sport ? SPORT_LABELS[parsed.sport] : '';
  const title =
    parsed.sport && parsed.tokens.length === 0
      ? `${sportTitle} games`
      : `Results for “${query.trim()}”`;
  const historyLoading = historyState === 'loading';
  const showHistoryNote = historyLoading && (tab === 'all' || tab === 'recent');
  const asksHighSchool = HIGH_SCHOOL_PATTERN.test(query);

  return (
    <section className="search-view container" id="search-results" aria-labelledby="search-results-title">
      <div className="search-view-head">
        <div className="search-view-copy">
          <span className="section-kicker">
            <Search size={14} aria-hidden="true" /> Search results
          </span>
          <h2 id="search-results-title">{title}</h2>
          <p>
            Live games, finals from the last 2 days, past games from the last {historyDays} days,
            and games in the next 8 days. Open any game for scores and official ways to watch or
            listen.
          </p>
        </div>
        <div className="search-view-actions">
          <span className="search-view-count">
            {counts.all} {counts.all === 1 ? 'game' : 'games'}
          </span>
          <button type="button" className="btn btn-ghost" onClick={onClear}>
            <X size={15} aria-hidden="true" /> Clear search
          </button>
        </div>
      </div>

      {counts.all > 0 && (
        <div className="search-tabs" aria-label="Filter search results">
          {visibleTabs.map((item) => (
            <button
              key={item.key}
              type="button"
              className={`search-tab ${tab === item.key ? 'is-active' : ''}`}
              aria-pressed={tab === item.key}
              onClick={() => {
                setTab(item.key);
                setVisible(initialPageSize());
              }}
            >
              {item.label}
              <span>{counts[item.key]}</span>
            </button>
          ))}
        </div>
      )}

      {counts.all === 0 && historyLoading ? (
        <div className="search-history-note" role="status">
          <LoaderCircle className="spin" size={18} aria-hidden="true" />
          <span>Searching past games for “{query.trim()}”…</span>
        </div>
      ) : counts.all === 0 ? (
        <div className="empty-state search-empty">
          <span className="empty-icon">
            <SearchX size={28} aria-hidden="true" />
          </span>
          <h3>No games found for “{query.trim()}”</h3>
          <p>
            {asksHighSchool
              ? 'OpenPlay does not list high school games yet. For high school scores, use the official score sites below.'
              : `Try a team, city, league or sport. Examples: Lakers, Boston, NCAA hockey, Premier League. We show live games, finals from the last 2 days, past games from the last ${historyDays} days, and games in the next 8 days.`}
          </p>
          {asksHighSchool && (
            <>
              <p className="search-empty-note">
                High school schedules and scores come from each state or school. OpenPlay can add
                them when a free, official data source is available.
              </p>
              <div className="search-empty-links">
                <a
                  className="btn btn-ghost"
                  href="https://www.maxpreps.com/"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  MaxPreps <ExternalLink size={14} aria-hidden="true" />
                </a>
                <a
                  className="btn btn-ghost"
                  href="https://www.nfhsnetwork.com/"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  NFHS Network <ExternalLink size={14} aria-hidden="true" />
                </a>
              </div>
            </>
          )}
          <button type="button" className="btn btn-lime" onClick={onClear}>
            Clear search
          </button>
        </div>
      ) : activeTotal === 0 ? (
        <div className="search-tab-empty">
          <p>No games match this filter.</p>
          <button type="button" className="btn btn-ghost" onClick={() => setTab('all')}>
            Show all {counts.all} games
          </button>
        </div>
      ) : (
        <>
          {visibleSections.map((section, index) => (
            <Fragment key={section.key}>
              <div className="search-group-head">
                <div>
                  <h3>{section.title}</h3>
                  <p>{section.note}</p>
                </div>
                <span>
                  {section.allGames.length} {section.allGames.length === 1 ? 'game' : 'games'}
                </span>
              </div>
              <div className="search-cards">
                {section.games.map((game) => (
                  <SearchCard key={game.id} game={game} now={now} onOpen={onOpen} />
                ))}
              </div>
              {index === 0 && (
                <div className="search-ad-wrap">
                  <AdSlot variant="feed" />
                </div>
              )}
            </Fragment>
          ))}

          {showHistoryNote && (
            <div className="search-history-note" role="status">
              <LoaderCircle className="spin" size={18} aria-hidden="true" />
              <span>Searching past games for “{query.trim()}”…</span>
            </div>
          )}

          {activeTotal > shownTotal && (
            <div className="load-more-wrap">
              <button
                type="button"
                className="btn btn-ghost btn-lg"
                onClick={() => setVisible((count) => count + PAGE_SIZE)}
              >
                Show {Math.min(PAGE_SIZE, activeTotal - shownTotal)} more{' '}
                {activeTotal - shownTotal === 1 ? 'game' : 'games'}
                <ChevronDown size={17} aria-hidden="true" />
              </button>
              <span>
                Showing {shownTotal} of {activeTotal}
              </span>
            </div>
          )}
          {activeTotal > PAGE_SIZE && shownTotal === activeTotal && (
            <p className="all-shown">You have seen all {activeTotal} matching games.</p>
          )}
        </>
      )}
    </section>
  );
}

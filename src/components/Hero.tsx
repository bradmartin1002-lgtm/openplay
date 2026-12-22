import { useEffect, useRef, useState, type RefObject } from 'react';
import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  RefreshCw,
  Search,
  ShieldCheck,
  Wallet,
  X,
} from 'lucide-react';
import { QUICK_SEARCHES } from '../data';
import type { Game, Meta } from '../types';
import { dayChipLabel, formatLiveDetail, formatTime, localDateKey } from '../utils';
import { ScanPanel } from './ScanPanel';
import { SportIcon } from './SportIcon';

interface HeroProps {
  meta: Meta;
  query: string;
  onQueryChange: (value: string) => void;
  inputRef: RefObject<HTMLInputElement | null>;
  onQuickSearch: (term: string) => void;
  onSubmitSearch: () => void;
  onOpenGame: (game: Game) => void;
  resultCount: number | null;
  suggestions: Game[];
  checkingPast: boolean;
}

export function Hero({
  meta,
  query,
  onQueryChange,
  inputRef,
  onQuickSearch,
  onSubmitSearch,
  onOpenGame,
  resultCount,
  suggestions,
  checkingPast,
}: HeroProps) {
  const trimmedQuery = query.trim();
  const [panelOpen, setPanelOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!trimmedQuery) setPanelOpen(false);
  }, [trimmedQuery]);

  useEffect(() => {
    function onPointerDown(event: PointerEvent) {
      if (wrapRef.current && !wrapRef.current.contains(event.target as Node)) {
        setPanelOpen(false);
      }
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') setPanelOpen(false);
    }
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  const showPanel = panelOpen && trimmedQuery.length > 0;
  const total = resultCount ?? suggestions.length;

  function submitSearch() {
    setPanelOpen(false);
    inputRef.current?.blur();
    onSubmitSearch();
  }

  return (
    <section className="hero" id="top">
      <div className="hero-backdrop" aria-hidden="true">
        <span className="hero-orb hero-orb--one" />
        <span className="hero-orb hero-orb--two" />
        <span className="hero-grid-lines" />
      </div>

      <div className="container hero-grid">
        <div className="hero-copy">
          <p className="eyebrow">
            <span className="eyebrow-mark" aria-hidden="true" />
            Live sport · Zero subscription
          </p>
          <h1>
            Find the game.
            <br />
            <span className="hero-accent">Find the free view.</span>
          </h1>
          <p className="hero-lede">
            Live scores, start times and official ways to watch every sport. One free guide,
            refreshed every 30 seconds.
          </p>

          <div className="hero-search-wrap" ref={wrapRef}>
            <form
              className="hero-search"
              role="search"
              onSubmit={(event) => {
                event.preventDefault();
                submitSearch();
              }}
            >
              <Search className="search-icon" size={22} aria-hidden="true" />
              <input
                ref={inputRef}
                type="search"
                value={query}
                onChange={(event) => {
                  onQueryChange(event.target.value);
                  setPanelOpen(true);
                }}
                onFocus={() => {
                  if (query.trim()) setPanelOpen(true);
                }}
                placeholder="Search a team, game, city or league…"
                aria-label="Search teams, games, cities, leagues or sports"
                autoComplete="off"
                spellCheck={false}
                enterKeyHint="search"
              />
              {query ? (
                <button
                  type="button"
                  className="search-clear"
                  onClick={() => {
                    onQueryChange('');
                    setPanelOpen(false);
                    inputRef.current?.focus();
                  }}
                  aria-label="Clear search"
                >
                  <X size={18} aria-hidden="true" />
                </button>
              ) : (
                <kbd className="search-kbd" title="Press / to search">
                  /
                </kbd>
              )}
              <button type="submit" className="search-submit" aria-label="Find games">
                <span>Find games</span>
                <ArrowRight size={18} aria-hidden="true" />
              </button>
            </form>

            {showPanel && (
              <div className="search-panel" id="search-suggestions" aria-label="Search results">
                {total > 0 ? (
                  <>
                    <div className="search-panel-head">
                      <span>
                        {total} {total === 1 ? 'game' : 'games'} found
                      </span>
                      <span className="search-panel-tip">Tap a game to open it</span>
                    </div>
                    <ul className="search-results">
                      {suggestions.map((game) => {
                        const live = game.status.state === 'in';
                        const finished = game.status.state === 'post';
                        const when = live
                          ? `Live · ${formatLiveDetail(game)}`
                          : finished
                            ? `Final · ${dayChipLabel(localDateKey(game.start), new Date())}`
                            : `${dayChipLabel(localDateKey(game.start), new Date())} · ${formatTime(game.start)}`;
                        return (
                          <li key={game.id}>
                            <button
                              type="button"
                              className="search-result"
                              onClick={() => {
                                setPanelOpen(false);
                                onOpenGame(game);
                              }}
                            >
                              <span className="search-result-icon" aria-hidden="true">
                                <SportIcon sport={game.sport} size={16} />
                              </span>
                              <span className="search-result-copy">
                                <b>{game.title}</b>
                                <small>
                                  {game.leagueName || game.league} · {when}
                                </small>
                              </span>
                              <span className={`watch-pill watch-pill--${game.watch.status}`}>
                                {game.watch.badge}
                              </span>
                              <ArrowUpRight size={15} aria-hidden="true" />
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                    <button type="button" className="search-panel-all" onClick={submitSearch}>
                      See all {total} results <ArrowDown size={14} aria-hidden="true" />
                    </button>
                  </>
                ) : (
                  <>
                    <div className="search-panel-empty">
                      {checkingPast ? (
                        <>
                          <b>Checking past games for “{trimmedQuery}”…</b>
                          <span>Looking back over the last 3 weeks.</span>
                        </>
                      ) : (
                        <>
                          <b>No games found for “{trimmedQuery}”</b>
                          <span>
                            Try a team, city, league or sport. Examples: Lakers, Boston, NCAA hockey,
                            Premier League.
                          </span>
                        </>
                      )}
                    </div>
                    <button type="button" className="search-panel-all" onClick={submitSearch}>
                      Open full results <ArrowDown size={14} aria-hidden="true" />
                    </button>
                  </>
                )}
              </div>
            )}
          </div>

          {trimmedQuery && resultCount !== null && (
            <div className="search-hint" role="status">
              <span>
                {resultCount > 0 ? (
                  <>
                    <b>{resultCount}</b> {resultCount === 1 ? 'game matches' : 'games match'} “{trimmedQuery}”
                  </>
                ) : checkingPast ? (
                  <>Checking past games for “{trimmedQuery}”…</>
                ) : (
                  <>No games match “{trimmedQuery}” right now</>
                )}
              </span>
              <button type="button" onClick={submitSearch}>
                View results <ArrowDown size={14} aria-hidden="true" />
              </button>
            </div>
          )}

          <div className="quick-row">
            <span className="quick-label">Try</span>
            {QUICK_SEARCHES.map((term) => (
              <button key={term} type="button" className="quick-chip" onClick={() => onQuickSearch(term)}>
                {term}
              </button>
            ))}
          </div>

          <ul className="hero-trust" aria-label="Why OpenPlay is free and safe">
            <li>
              <ShieldCheck size={15} aria-hidden="true" /> Official sources only
            </li>
            <li>
              <RefreshCw size={15} aria-hidden="true" /> Rescans every 30 seconds
            </li>
            <li>
              <Wallet size={15} aria-hidden="true" /> No account. No card.
            </li>
          </ul>
        </div>

        <ScanPanel meta={meta} />
      </div>
    </section>
  );
}

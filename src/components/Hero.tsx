import { useRef, type RefObject } from 'react';
import { ArrowDown, ArrowRight, RefreshCw, Search, ShieldCheck, Tv, Wallet, X } from 'lucide-react';
import { QUICK_SEARCHES } from '../data';
import type { Meta } from '../types';
import { ScanPanel } from './ScanPanel';

interface HeroProps {
  meta: Meta;
  query: string;
  onQueryChange: (value: string) => void;
  inputRef: RefObject<HTMLInputElement | null>;
  onQuickSearch: (term: string) => void;
  onBrowse: () => void;
  onOpenLounge: () => void;
  resultCount: number | null;
}

const TICKER_ITEMS = [
  'Soccer',
  'Football',
  'Basketball',
  'Hockey',
  'Baseball',
  'Tennis',
  'Golf',
  'MMA',
  'Motorsport',
  '37 leagues & tours',
  'One free guide',
];

export function Hero({
  meta,
  query,
  onQueryChange,
  inputRef,
  onQuickSearch,
  onBrowse,
  onOpenLounge,
  resultCount,
}: HeroProps) {
  const trimmedQuery = query.trim();
  const tickerGroup = useRef<HTMLSpanElement>(null);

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
            Live scores, start times and official ways to watch or listen across soccer, football,
            hockey, basketball and more. FreeFinder scans every fixture, all day.
          </p>

          <form
            className="hero-search"
            role="search"
            onSubmit={(event) => {
              event.preventDefault();
              onBrowse();
            }}
          >
            <Search className="search-icon" size={22} aria-hidden="true" />
            <input
              ref={inputRef}
              type="search"
              value={query}
              onChange={(event) => onQueryChange(event.target.value)}
              placeholder="Search teams, leagues or sports…"
              aria-label="Search teams, leagues or sports"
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

          {trimmedQuery && resultCount !== null && (
            <div className="search-hint" role="status">
              <span>
                {resultCount > 0 ? (
                  <>
                    <b>{resultCount}</b> {resultCount === 1 ? 'game matches' : 'games match'} “{trimmedQuery}”
                  </>
                ) : (
                  <>No games match “{trimmedQuery}” right now</>
                )}
              </span>
              <button type="button" onClick={onBrowse}>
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
            <button type="button" className="quick-link" onClick={onOpenLounge}>
              <Tv size={15} aria-hidden="true" /> Or watch a free live channel
            </button>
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

      <div className="hero-ticker" aria-label="Sports covered">
        <div className="ticker-track">
          <span className="ticker-group" ref={tickerGroup}>
            {TICKER_ITEMS.map((item) => (
              <span className="ticker-item" key={item}>
                {item}
                <i aria-hidden="true" />
              </span>
            ))}
          </span>
          <span className="ticker-group" aria-hidden="true">
            {TICKER_ITEMS.map((item) => (
              <span className="ticker-item" key={item}>
                {item}
                <i />
              </span>
            ))}
          </span>
        </div>
      </div>
    </section>
  );
}

import type { CSSProperties } from 'react';
import { ArrowUpRight, Globe2, Play, Tv } from 'lucide-react';
import { CHANNELS_CHECKED, FREE_TV_GUIDES, SPORT_COLORS } from '../data';
import { SportIcon } from './SportIcon';

interface FreeTvGuideProps {
  onOpenLounge: () => void;
}

export function FreeTvGuide({ onOpenLounge }: FreeTvGuideProps) {
  return (
    <section className="free-tv-section" id="free-tv" aria-labelledby="free-tv-title">
      <div className="container">
        <div className="section-head">
          <div className="section-head-copy">
            <span className="section-kicker">
              <Tv size={14} aria-hidden="true" /> Always free
            </span>
            <h2 id="free-tv-title">Free channels for live sport, replays &amp; highlights</h2>
            <p>
              Official free channels and services for live games, replays and highlights. Availability
              changes by country, so each card tells you where it works before you click.
            </p>
          </div>
          <button type="button" className="btn btn-lime btn-lg" onClick={onOpenLounge}>
            <Play size={17} fill="currentColor" aria-hidden="true" /> Open the TV lounge
          </button>
        </div>

        <p className="swipe-hint" aria-hidden="true">
          Swipe to see all →
        </p>
        <div className="free-tv-grid">
          {FREE_TV_GUIDES.map((item) => (
            <article
              key={item.id}
              className={`free-tv-card ${item.isLounge ? 'free-tv-card--lounge' : ''}`}
              style={{ '--accent': SPORT_COLORS[item.sport] } as CSSProperties}
            >
              <div className="free-tv-top">
                <span className="free-tv-icon">
                  <SportIcon sport={item.sport} size={20} />
                </span>
                <span className="free-tv-tag">{item.tag}</span>
              </div>
              <h3>{item.title}</h3>
              <p className="free-tv-region">
                <Globe2 size={13} aria-hidden="true" /> {item.region}
              </p>
              <p className="free-tv-desc">{item.description}</p>
              {item.isLounge ? (
                <button type="button" className="free-tv-link" onClick={onOpenLounge}>
                  {item.linkLabel} <ArrowUpRight size={15} aria-hidden="true" />
                </button>
              ) : (
                <a className="free-tv-link" href={item.url} target="_blank" rel="noopener noreferrer">
                  {item.linkLabel} <ArrowUpRight size={15} aria-hidden="true" />
                </a>
              )}
            </article>
          ))}
        </div>

        <p className="free-tv-footnote">
          Every link above goes to the official league, broadcaster or platform. Links checked{' '}
          {CHANNELS_CHECKED}. OpenPlay never hosts or restreams a game, and some free offers need a
          free account or are limited by region.
        </p>
      </div>
    </section>
  );
}

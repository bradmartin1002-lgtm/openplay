import type { CSSProperties } from 'react';
import { ArrowUpRight, Clapperboard, Globe2, ShieldCheck } from 'lucide-react';
import { CHANNELS_CHECKED, HIGHLIGHTS_CHANNELS, SPORT_COLORS, SPORT_LABELS } from '../data';
import { SportIcon } from './SportIcon';

export function HighlightsGuide() {
  return (
    <section className="highlights-section" id="highlights" aria-labelledby="highlights-title">
      <div className="container">
        <div className="section-head">
          <div className="section-head-copy">
            <span className="section-kicker">
              <Clapperboard size={14} aria-hidden="true" /> Official channels · Free clips
            </span>
            <h2 id="highlights-title">Past games &amp; highlights</h2>
            <p>
              Official league and tour channels with free highlights, recaps and clips. Each match
              window also shows the right highlights link for that league.
            </p>
          </div>
          <span className="highlights-pill">
            <ShieldCheck size={14} aria-hidden="true" /> Official channels only
          </span>
        </div>

        <p className="swipe-hint" aria-hidden="true">
          Swipe to see all →
        </p>
        <div className="highlights-grid">
          {HIGHLIGHTS_CHANNELS.map((channel) => (
            <article
              key={channel.id}
              className="highlights-card"
              style={{ '--accent': SPORT_COLORS[channel.sport] } as CSSProperties}
            >
              <div className="highlights-top">
                <span className="highlights-icon">
                  <SportIcon sport={channel.sport} size={18} />
                </span>
                <span className="highlights-tag">{channel.tag}</span>
              </div>
              <h3>{channel.title}</h3>
              <p className="highlights-handle">
                <Globe2 size={11} aria-hidden="true" /> {SPORT_LABELS[channel.sport]} · {channel.handle}
              </p>
              <p className="highlights-note">{channel.note}</p>
              <a
                className="highlights-link"
                href={channel.url}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Open ${channel.title} in a new tab`}
              >
                Open channel <ArrowUpRight size={14} aria-hidden="true" />
              </a>
            </article>
          ))}
        </div>

        <p className="highlights-footnote">
          Links checked {CHANNELS_CHECKED}. Every link opens the league or broadcaster’s own channel
          in a new tab. Free highlights and clips do not include full live games unless stated.
          OpenPlay does not host, record or restream any video. Channel availability can vary by
          country.
        </p>
      </div>
    </section>
  );
}

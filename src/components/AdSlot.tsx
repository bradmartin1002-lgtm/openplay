import { useEffect, useRef } from 'react';
import { ArrowUpRight, Megaphone, Sparkles } from 'lucide-react';
import { useAds } from '../ads';
import type { AdVariant } from '../types';

interface AdSlotProps {
  variant: AdVariant;
  className?: string;
}

const LIVE_FORMATS: Record<AdVariant, { format: string; responsive: string }> = {
  leaderboard: { format: 'auto', responsive: 'true' },
  feed: { format: 'auto', responsive: 'true' },
  rectangle: { format: 'rectangle', responsive: 'false' },
  window: { format: 'rectangle', responsive: 'false' },
};

/**
 * Renders a real AdSense unit when ADSENSE_CLIENT and the matching slot ID are
 * configured. Otherwise it keeps the same footprint filled with a house ad, so
 * the advertising space is always visible and never collapses the layout.
 */
export function AdSlot({ variant, className = '' }: AdSlotProps) {
  const { ads, ready, failed } = useAds();
  const slotId =
    variant === 'leaderboard'
      ? ads.slots.leaderboard
      : variant === 'feed'
        ? ads.slots.feed
        : variant === 'window'
          ? ads.slots.window
          : ads.slots.rectangle;

  const shouldRenderLive = Boolean(ads.client && slotId && ready && !failed);
  const pushed = useRef(false);

  useEffect(() => {
    if (!shouldRenderLive || pushed.current) return;
    pushed.current = true;
    try {
      const w = window as Window & { adsbygoogle?: Record<string, unknown>[] };
      w.adsbygoogle = w.adsbygoogle || [];
      w.adsbygoogle.push({});
    } catch {
      pushed.current = false;
    }
  }, [shouldRenderLive, slotId]);

  if (shouldRenderLive) {
    const liveFormat = LIVE_FORMATS[variant];
    return (
      <div className={`ad-slot ad-slot--live ad-slot--${variant} ${className}`} aria-label="Advertisement">
        <span className="ad-label">Advertisement</span>
        <ins
          key={`${ads.client}:${slotId}`}
          className="adsbygoogle"
          style={{ display: 'block', width: '100%' }}
          data-ad-client={ads.client}
          data-ad-slot={slotId}
          data-ad-format={liveFormat.format}
          data-full-width-responsive={liveFormat.responsive}
        />
      </div>
    );
  }

  return <HouseAd variant={variant} className={className} />;
}

function HouseAd({ variant, className = '' }: AdSlotProps) {
  if (variant === 'leaderboard') {
    return (
      <aside className={`ad-slot ad-slot--house ad-slot--leaderboard ${className}`} aria-label="Advertising space">
        <span className="ad-label">Advertisement</span>
        <div className="ad-leaderboard-inner">
          <span className="ad-space-pill">
            <Megaphone size={14} aria-hidden="true" /> Ad space · 970 × 90
          </span>
          <div className="ad-leaderboard-copy">
            <strong>Your brand, before kickoff.</strong>
            <span>Reach fans while they choose their next game.</span>
          </div>
          <span className="ad-leaderboard-cta">
            Sponsor this slot <ArrowUpRight size={15} aria-hidden="true" />
          </span>
        </div>
      </aside>
    );
  }

  if (variant === 'feed') {
    return (
      <aside className={`ad-slot ad-slot--house ad-slot--feed ${className}`} aria-label="Advertising space">
        <span className="ad-label">Advertisement</span>
        <div className="ad-feed-inner">
          <div className="ad-feed-copy">
            <span className="ad-kicker">Sponsored slot</span>
            <strong>Put your brand next to the games.</strong>
            <p>A native placement inside the fixture feed. Keeps fans in the page and your message in view.</p>
          </div>
          <div className="ad-feed-art" aria-hidden="true">
            <span className="ad-orbit ad-orbit--one" />
            <span className="ad-orbit ad-orbit--two" />
            <Sparkles size={28} />
          </div>
        </div>
      </aside>
    );
  }

  return (
    <aside
      className={`ad-slot ad-slot--house ad-slot--${variant} ${variant === 'rectangle' || variant === 'window' ? 'ad-slot--box' : ''} ${className}`}
      aria-label="Advertising space"
    >
      <span className="ad-label">Advertisement</span>
      <div className="ad-box-inner">
        <div className="ad-box-art" aria-hidden="true">
          <span className="ad-box-ring" />
          <span className="ad-box-glyph">A</span>
        </div>
        <span className="ad-kicker">300 × 250 · Sponsor slot</span>
        <strong>Your brand here.</strong>
        <p>Reach fans while they pick their next game.</p>
        <span className="ad-box-foot">
          Sponsor placement <ArrowUpRight size={14} aria-hidden="true" />
        </span>
      </div>
    </aside>
  );
}

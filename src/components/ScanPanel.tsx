import { useEffect, useState } from 'react';
import { AlertTriangle, Radar, ShieldCheck } from 'lucide-react';
import { SPORT_COLORS, SPORT_LABELS } from '../data';
import type { Meta, SportKey } from '../types';

interface ScanPanelProps {
  meta: Meta;
}

export function ScanPanel({ meta }: ScanPanelProps) {
  const [clock, setClock] = useState(() => Date.now());

  useEffect(() => {
    setClock(Date.now());
    const timer = window.setInterval(() => setClock(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [meta.nextScanAt]);

  const nextScanMs = new Date(meta.nextScanAt).getTime();
  const secondsLeft = Math.max(0, Math.ceil((nextScanMs - clock) / 1000));
  const scanning = secondsLeft <= 0;
  const timerText = scanning
    ? 'Scanning now…'
    : secondsLeft >= 60
      ? `Next scan in ${Math.floor(secondsLeft / 60)}:${String(secondsLeft % 60).padStart(2, '0')}`
      : `Next scan in 0:${String(secondsLeft).padStart(2, '0')}`;

  const topSports = (Object.entries(meta.sportCounts) as [SportKey, number][])
    .filter(([, count]) => count > 0)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 4);
  const maxCount = Math.max(1, ...topSports.map(([, count]) => count));

  return (
    <aside className="scan-panel" aria-label="FreeFinder live scan status">
      <span className="scan-sweep" aria-hidden="true" />
      <div className="scan-head">
        <div className="scan-brand">
          <span className="scan-brand-icon">
            <Radar size={18} aria-hidden="true" />
          </span>
          <span className="scan-brand-copy">
            <strong>FreeFinder</strong>
            <small>Always scanning</small>
          </span>
        </div>
        <span className="scan-state">
          <span className="live-dot" aria-hidden="true" /> LIVE
        </span>
      </div>

      <div className="scan-metrics">
        <div className="scan-metric">
          <span>Games in window</span>
          <strong>{meta.upcomingCount}</strong>
        </div>
        <div className="scan-metric">
          <span>Live right now</span>
          <strong>{meta.liveCount}</strong>
        </div>
        <div className="scan-metric scan-metric--free">
          <span>Free streams found</span>
          <strong>{meta.freeCount}</strong>
        </div>
        <div className="scan-metric">
          <span>Free TV checks</span>
          <strong>{meta.checkCount}</strong>
        </div>
      </div>

      <div className="scan-bars-head">
        <span>Scan coverage</span>
        <span>
          {meta.leaguesScanned} leagues &amp; tours
        </span>
      </div>

      <div className="scan-bars">
        {topSports.length > 0 ? (
          topSports.map(([sport, count]) => (
            <div className="scan-row" key={sport}>
              <span className="scan-row-label">
                <i style={{ background: SPORT_COLORS[sport] }} aria-hidden="true" />
                {SPORT_LABELS[sport]}
              </span>
              <span className="scan-bar" aria-hidden="true">
                <i style={{ width: `${Math.max(7, (count / maxCount) * 100)}%`, background: SPORT_COLORS[sport] }} />
              </span>
              <b>{count}</b>
            </div>
          ))
        ) : (
          <p className="scan-empty">The first schedule scan is finishing now.</p>
        )}
      </div>

      {meta.scanWarning && (
        <p className="scan-warning" role="status">
          <AlertTriangle size={14} aria-hidden="true" /> {meta.scanWarning}
        </p>
      )}

      <div className="scan-foot">
        <span>
          <ShieldCheck size={14} aria-hidden="true" /> Official sources only
        </span>
        <span className="scan-timer">{timerText}</span>
      </div>
    </aside>
  );
}

import { AlertTriangle, Radar, ShieldCheck } from 'lucide-react';
import type { Meta } from '../types';

interface ScanPanelProps {
  meta: Meta;
}

export function ScanPanel({ meta }: ScanPanelProps) {
  return (
    <aside className="scan-panel scan-panel--simple" aria-label="FreeFinder live scan status">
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
          <span>Games tracked</span>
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

      {meta.scanWarning && (
        <p className="scan-warning" role="status">
          <AlertTriangle size={14} aria-hidden="true" /> {meta.scanWarning}
        </p>
      )}

      <div className="scan-foot">
        <span>
          <ShieldCheck size={14} aria-hidden="true" /> Official sources only
        </span>
        <span className="scan-timer">
          {meta.leaguesScanned} leagues · every 2 min
        </span>
      </div>
    </aside>
  );
}

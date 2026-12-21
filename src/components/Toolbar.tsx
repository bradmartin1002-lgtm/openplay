import { CalendarDays, ChevronDown, Sparkles } from 'lucide-react';
import { CATEGORIES, SPORT_COLORS } from '../data';
import type { CategoryKey } from '../types';
import { dayChipLabel } from '../utils';
import { SportIcon } from './SportIcon';

interface ToolbarProps {
  category: CategoryKey;
  onCategory: (category: CategoryKey) => void;
  counts: Record<CategoryKey, number>;
  day: string;
  onDay: (day: string) => void;
  dayKeys: string[];
  freeOnly: boolean;
  onFreeOnly: (value: boolean) => void;
  now: Date;
  resultCount: number;
  query: string;
  windowDays: number;
  onClearSearch: () => void;
}

export function Toolbar({
  category,
  onCategory,
  counts,
  day,
  onDay,
  dayKeys,
  freeOnly,
  onFreeOnly,
  now,
  resultCount,
  query,
  windowDays,
  onClearSearch,
}: ToolbarProps) {
  const activeCategory = CATEGORIES.find((item) => item.key === category);
  const trimmedQuery = query.trim();

  // Only show sports that have games for the current search or filter.
  const visibleCategories = CATEGORIES.filter(
    (item) => item.key === 'all' || item.key === category || (counts[item.key] ?? 0) > 0,
  );

  return (
    <div className="toolbar-wrap">
      <div className="container">
        <div className="category-row" aria-label="Filter by sport">
          {visibleCategories.map((item) => {
            const active = category === item.key;
            const count = counts[item.key] ?? 0;
            const color = item.key === 'all' ? '#d8ff3e' : SPORT_COLORS[item.key];
            return (
              <button
                key={item.key}
                type="button"
                className={`cat-pill ${active ? 'is-active' : ''} ${count === 0 ? 'is-empty' : ''}`}
                style={{ '--cat-color': color } as React.CSSProperties}
                aria-pressed={active}
                onClick={() => onCategory(item.key)}
              >
                <SportIcon sport={item.key} size={17} />
                <span className="cat-label">{item.label}</span>
                <span className="cat-count">{count}</span>
              </button>
            );
          })}
        </div>

        <div className="filter-row">
          <div className="result-summary" role="status" aria-live="polite">
            <strong>{resultCount}</strong> {resultCount === 1 ? 'game' : 'games'}
            {trimmedQuery ? (
              <>
                {' '}
                for <span className="summary-strong">“{trimmedQuery}”</span>{' '}
                <button type="button" className="summary-clear" onClick={onClearSearch}>
                  Clear
                </button>
              </>
            ) : null}
            {category !== 'all' && activeCategory ? <> in {activeCategory.label}</> : null}
            {day !== 'all' ? <> on {dayChipLabel(day, now)}</> : null}
          </div>

          <div className="filter-controls">
            <button
              type="button"
              className={`free-toggle ${freeOnly ? 'is-on' : ''}`}
              aria-pressed={freeOnly}
              onClick={() => onFreeOnly(!freeOnly)}
            >
              <span className="toggle-track" aria-hidden="true">
                <span className="toggle-thumb" />
              </span>
              <Sparkles size={14} aria-hidden="true" />
              Free options only
            </button>

            <label className="day-select-wrap">
              <CalendarDays size={15} aria-hidden="true" />
              <span className="sr-only">Filter by day</span>
              <select className="day-select" value={day} onChange={(event) => onDay(event.target.value)}>
                <option value="all">All days · last 2 + next {windowDays}</option>
                {dayKeys.map((key) => (
                  <option key={key} value={key}>
                    {dayChipLabel(key, now)}
                  </option>
                ))}
              </select>
              <ChevronDown size={14} className="select-chevron" aria-hidden="true" />
            </label>
          </div>
        </div>
      </div>
    </div>
  );
}

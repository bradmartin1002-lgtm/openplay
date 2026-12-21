import type { CSSProperties } from 'react';
import { ArrowUpRight, Radar } from 'lucide-react';
import { SPORT_COLORS } from '../data';
import type { Game } from '../types';
import { formatLiveDetail, formatTime, relativeStart } from '../utils';
import { SportIcon } from './SportIcon';

interface LiveRailProps {
  liveGames: Game[];
  nextUp: Game | null;
  nowMs: number;
  onOpen: (game: Game) => void;
}

export function LiveRail({ liveGames, nextUp, nowMs, onOpen }: LiveRailProps) {
  if (liveGames.length === 0) {
    return (
      <section className="live-section live-section--quiet container" id="live-now" aria-label="Live radar">
        <div className="quiet-live">
          <div className="quiet-live-left">
            <span className="quiet-radar">
              <Radar size={19} aria-hidden="true" />
            </span>
            <div>
              <span className="section-kicker">Live radar</span>
              <strong>No games are live at this moment.</strong>
            </div>
          </div>
          {nextUp && (
            <div className="quiet-next">
              <span className="quiet-next-label">Next up</span>
              <b>{nextUp.title}</b>
              <span>
                {formatTime(nextUp.start)} · {relativeStart(nextUp.start, nowMs)}
              </span>
            </div>
          )}
        </div>
      </section>
    );
  }

  return (
    <section className="live-section container" id="live-now" aria-label="Live now">
      <div className="live-head">
        <div>
          <span className="section-kicker">
            <span className="live-dot" aria-hidden="true" /> Live right now
          </span>
          <h2>
            {liveGames.length} {liveGames.length === 1 ? 'game' : 'games'} in play
          </h2>
        </div>
        {nextUp && (
          <div className="next-up-chip">
            <span className="next-up-label">Next up</span>
            <b>{nextUp.title}</b>
            <span className="next-up-time">
              {formatTime(nextUp.start)} · {relativeStart(nextUp.start, nowMs)}
            </span>
          </div>
        )}
      </div>

      <div className="live-rail">
        {liveGames.map((game) => {
          const accent = SPORT_COLORS[game.sport];
          const isMatch = game.kind === 'match' && game.home && game.away;
          return (
            <button
              key={game.id}
              type="button"
              className="live-card"
              style={{ '--accent': accent } as CSSProperties}
              onClick={() => onOpen(game)}
              aria-label={`Open live match window for ${game.title}, ${game.league}`}
            >
              <span className="live-card-top">
                <span className="live-league">
                  <SportIcon sport={game.sport} size={15} />
                  {game.league}
                </span>
                <span className="status-live">
                  <span className="live-dot" aria-hidden="true" /> LIVE
                </span>
              </span>

              {isMatch && game.home && game.away ? (
                <span className="live-teams">
                  <span className="live-team">
                    <span className="live-team-name">{game.home.name}</span>
                    <b>{game.home.score ?? '–'}</b>
                  </span>
                  <span className="live-team">
                    <span className="live-team-name">{game.away.name}</span>
                    <b>{game.away.score ?? '–'}</b>
                  </span>
                </span>
              ) : (
                <span className="live-event-title">{game.title}</span>
              )}

              <span className="live-card-foot">
                <span className="live-detail">
                  <span className="live-dot" aria-hidden="true" />
                  {formatLiveDetail(game)}
                </span>
                <span className="live-open">
                  Open window <ArrowUpRight size={14} aria-hidden="true" />
                </span>
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}

import type { CSSProperties, KeyboardEvent, MouseEvent } from 'react';
import { ArrowUpRight, CircleCheck, MapPin, Star, Tv, Users, Zap } from 'lucide-react';
import { SPORT_COLORS } from '../data';
import type { Game, Team, WatchStatus } from '../types';
import { formatLiveDetail, formatTime, localDateKey, relativeStart } from '../utils';
import { SportIcon } from './SportIcon';
import { TeamCrest } from './TeamCrest';

interface GameCardProps {
  game: Game;
  now: Date;
  onOpen: (game: Game) => void;
  isFavorite: (sport: Game['sport'], teamName: string) => boolean;
  onToggleFavorite: (team: Team, game: Game) => void;
}

function dayTag(iso: string, now: Date): string {
  const key = localDateKey(iso);
  const todayKey = localDateKey(now);
  const tomorrowKey = localDateKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 12));
  if (key === todayKey) return 'Today';
  if (key === tomorrowKey) return 'Tomorrow';
  return new Date(iso).toLocaleDateString(undefined, { weekday: 'short' });
}

function WatchPill({ status, label, title }: { status: WatchStatus; label: string; title: string }) {
  return (
    <span className={`watch-pill watch-pill--${status}`} title={title}>
      {status === 'free' && <Zap size={12} aria-hidden="true" />}
      {status === 'check' && <CircleCheck size={12} aria-hidden="true" />}
      {status === 'official' && <Tv size={12} aria-hidden="true" />}
      {label}
    </span>
  );
}

export function GameCard({ game, now, onOpen, isFavorite, onToggleFavorite }: GameCardProps) {
  const isLive = game.status.state === 'in';
  const isPost = game.status.state === 'post';
  const accent = SPORT_COLORS[game.sport];
  const nowMs = now.getTime();
  const venue = game.venue || game.location || game.leagueName;
  const isMatch = game.kind === 'match' && game.home && game.away;

  const style = {
    '--accent': accent,
    '--home-glow': game.home?.color ? `#${game.home.color}` : accent,
  } as CSSProperties;

  function handleKeyDown(event: KeyboardEvent<HTMLElement>) {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      onOpen(game);
    }
  }

  function favoriteButton(team: Team) {
    const favorite = isFavorite(game.sport, team.name);
    return (
      <button
        type="button"
        className={`team-fav ${favorite ? 'is-fav' : ''}`}
        aria-pressed={favorite}
        aria-label={favorite ? `Remove ${team.name} from favorites` : `Add ${team.name} to favorites`}
        title={favorite ? 'Remove from favorites' : 'Add to favorites'}
        onClick={(event: MouseEvent<HTMLButtonElement>) => {
          event.stopPropagation();
          onToggleFavorite(team, game);
        }}
        onKeyDown={(event) => {
          if (event.key === 'Enter' || event.key === ' ') event.stopPropagation();
        }}
      >
        <Star size={14} fill={favorite ? 'currentColor' : 'none'} aria-hidden="true" />
      </button>
    );
  }

  return (
    <article
      className={`game-card ${isLive ? 'is-live' : ''}`}
      style={style}
      role="button"
      tabIndex={0}
      onClick={() => onOpen(game)}
      onKeyDown={handleKeyDown}
      aria-label={`Open match window for ${game.title}, ${game.league}, ${
        isLive ? 'live now' : isPost ? 'final score' : `starts ${formatTime(game.start)}`
      }`}
    >
      <span className="card-accent" aria-hidden="true" />

      <header className="card-top">
        <div className="card-league">
          <span className="card-sport-icon">
            <SportIcon sport={game.sport} size={16} />
          </span>
          <span className="league-short">{game.league}</span>
          <span className="league-sep" aria-hidden="true">
            /
          </span>
          <span className="sport-label">{game.sportLabel}</span>
        </div>
        {isLive ? (
          <span className="status-live">
            <span className="live-dot" aria-hidden="true" /> LIVE
          </span>
        ) : isPost ? (
          <span className="status-final">FINAL</span>
        ) : (
          <span className="card-daytag">{dayTag(game.start, now)}</span>
        )}
      </header>

      {isMatch && game.home && game.away ? (
        <>
          <div className="card-body">
            <div className="teams">
              <div className="team-row">
                <TeamCrest team={game.home} />
                <span className="team-name-line">
                  <span className="team-name">{game.home.name}</span>
                  {favoriteButton(game.home)}
                </span>
                {game.home.record && <span className="team-record">{game.home.record}</span>}
                {(isLive || isPost) && <span className="team-score">{game.home.score ?? '–'}</span>}
              </div>
              <div className="team-row">
                <TeamCrest team={game.away} />
                <span className="team-name-line">
                  <span className="team-name">{game.away.name}</span>
                  {favoriteButton(game.away)}
                </span>
                {game.away.record && <span className="team-record">{game.away.record}</span>}
                {(isLive || isPost) && <span className="team-score">{game.away.score ?? '–'}</span>}
              </div>
            </div>
            {!isLive && !isPost && (
              <div className="card-timebox">
                <div className="card-time">{formatTime(game.start)}</div>
                <div className="card-rel">{relativeStart(game.start, nowMs)}</div>
              </div>
            )}
          </div>
          {isLive && (
            <div className="card-live-line">
              <span className="live-dot" aria-hidden="true" />
              {formatLiveDetail(game)}
            </div>
          )}
        </>
      ) : (
        <div className="card-body card-body--event">
          <div className="event-copy">
            <h3>{game.title}</h3>
            {isLive ? (
              <p className="event-live-line">
                <span className="live-dot" aria-hidden="true" /> {formatLiveDetail(game)}
              </p>
            ) : game.participants.length > 0 ? (
              <p className="event-field">
                <Users size={13} aria-hidden="true" /> {game.participants.join(' · ')}
              </p>
            ) : (
              <p className="event-field">{game.leagueName}</p>
            )}
          </div>
          {!isLive && !isPost && (
            <div className="card-timebox">
              <div className="card-time">{formatTime(game.start)}</div>
              <div className="card-rel">{relativeStart(game.start, nowMs)}</div>
            </div>
          )}
        </div>
      )}

      <footer className="card-foot">
        <span className="card-venue" title={venue}>
          <MapPin size={13} aria-hidden="true" />
          <span>{venue}</span>
        </span>
        <span className="card-foot-right">
          <WatchPill status={game.watch.status} label={game.watch.badge} title={game.watch.summary} />
          <span className="card-open" aria-hidden="true">
            <span className="card-open-label">Open</span>
            <ArrowUpRight size={15} />
          </span>
        </span>
      </footer>
    </article>
  );
}

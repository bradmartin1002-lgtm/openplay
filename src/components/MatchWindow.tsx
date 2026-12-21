import { useEffect, useState, type CSSProperties } from 'react';
import {
  ArrowUpRight,
  BarChart3,
  CalendarDays,
  CalendarPlus,
  Clapperboard,
  Compass,
  ExternalLink,
  Globe2,
  Headphones,
  Info,
  MapPin,
  Play,
  Radar,
  Share2,
  Sparkles,
  Star,
  Trophy,
  Tv,
  Zap,
} from 'lucide-react';
import { SPORT_COLORS } from '../data';
import type { Game, Team, WatchKind, WatchOption } from '../types';
import {
  downloadCalendar,
  formatCountdown,
  formatDateLong,
  formatEventRange,
  formatLiveDetail,
  formatTime,
  hexToRgba,
  relativeStart,
  shareGame,
} from '../utils';
import { AdSlot } from './AdSlot';
import { ModalShell } from './ModalShell';
import { SportIcon } from './SportIcon';
import { TeamCrest } from './TeamCrest';

interface MatchWindowProps {
  game: Game;
  onClose: () => void;
  onToast: (message: string) => void;
  lastScanAt?: string;
  isFavorite: (sport: Game['sport'], teamName: string) => boolean;
  onToggleFavorite: (team: Team, game: Game) => void;
}

const OPTION_TAGS: Record<WatchKind, string> = {
  free_match: 'Free stream',
  free_check: 'Free to check',
  free_explore: 'Free hub',
  highlights: 'Highlights',
  listen: 'Listen',
  official: 'Official',
};

function OptionIcon({ kind }: { kind: WatchKind }) {
  if (kind === 'free_match') return <Zap size={18} aria-hidden="true" />;
  if (kind === 'free_check') return <Sparkles size={18} aria-hidden="true" />;
  if (kind === 'free_explore') return <Compass size={18} aria-hidden="true" />;
  if (kind === 'highlights') return <Clapperboard size={18} aria-hidden="true" />;
  if (kind === 'listen') return <Headphones size={18} aria-hidden="true" />;
  return <ExternalLink size={18} aria-hidden="true" />;
}

function primaryCtaLabel(game: Game): string {
  const primary = game.watch.primary;
  if (primary.kind === 'free_match') return primary.label;
  if (primary.kind === 'free_check') {
    if (primary.label.startsWith('NWSL+')) return 'Open NWSL+ free stream';
    return primary.label.replace('Free TV with an antenna: ', 'Free TV with antenna: ');
  }
  if (primary.kind === 'highlights' || primary.kind === 'free_explore') return primary.label;
  return 'Open official match centre';
}

function WatchOptionRow({ option }: { option: WatchOption }) {
  return (
    <li>
      <a
        className={`option-row option-row--${option.kind}`}
        href={option.url}
        target="_blank"
        rel="noopener noreferrer"
      >
        <span className="option-icon">
          <OptionIcon kind={option.kind} />
        </span>
        <span className="option-copy">
          <span className="option-title-line">
            <b>{option.label}</b>
            <span className={`option-tag option-tag--${option.kind}`}>{OPTION_TAGS[option.kind]}</span>
            {option.region && (
              <span className="option-region">
                <Globe2 size={11} aria-hidden="true" /> {option.region}
              </span>
            )}
          </span>
          <span className="option-note">{option.note}</span>
        </span>
        <ArrowUpRight className="option-arrow" size={17} aria-hidden="true" />
      </a>
    </li>
  );
}

export function MatchWindow({
  game,
  onClose,
  onToast,
  lastScanAt,
  isFavorite,
  onToggleFavorite,
}: MatchWindowProps) {
  const [clock, setClock] = useState(() => Date.now());
  const isLive = game.status.state === 'in';
  const isPost = game.status.state === 'post';
  const accent = SPORT_COLORS[game.sport];
  const isMatch = game.kind === 'match' && game.home && game.away;
  const startMs = new Date(game.start).getTime();
  const listenOption = game.watch.options.find((option) => option.kind === 'listen');
  const whenText = game.kind === 'event' ? formatEventRange(game.start, game.end) : formatDateLong(game.start);

  useEffect(() => {
    setClock(Date.now());
    if (game.status.state !== 'pre') return;
    const timer = window.setInterval(() => setClock(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [game.start, game.status.state]);

  const homeGlow = game.home?.color ? hexToRgba(game.home.color, 0.45) : hexToRgba(accent, 0.28);
  const awayGlow = game.away?.color ? hexToRgba(game.away.color, 0.45) : hexToRgba(accent, 0.22);

  const screenStyle = {
    '--accent': accent,
    '--home-glow': homeGlow,
    '--away-glow': awayGlow,
  } as CSSProperties;

  const finderTitle = isPost
    ? game.watch.primary.kind === 'highlights'
      ? 'Final · free highlights & recap'
      : 'Final · official recap'
    : game.watch.status === 'free'
      ? 'Free stream found'
      : game.watch.status === 'check'
        ? 'Free view to check'
        : 'No free stream confirmed yet';
  const finderSub = isPost
    ? game.watch.primary.kind === 'highlights'
      ? 'Watch free highlights on the official channel.'
      : 'Open official links for results and replays.'
    : game.watch.status === 'official'
      ? 'FreeFinder keeps scanning. Official options are below.'
      : game.watch.status === 'free'
        ? 'Official free stream on PWHL.com and YouTube.'
        : game.watch.primary.label;

  async function handleShare() {
    const result = await shareGame(game);
    if (result === 'copied') onToast('Game link copied to clipboard.');
    else if (result === 'shared') onToast('Game link shared.');
    else if (result === 'failed') onToast('Could not copy the link. Copy it from the address bar.');
  }

  function handleCalendar() {
    downloadCalendar(game);
    onToast('Calendar file downloaded. Open it to add the game.');
  }

  return (
    <ModalShell
      eyebrow={`Match window · ${game.league}`}
      labelledBy="match-window-title"
      onClose={onClose}
      className="match-window"
    >
      <div className="window-body">
        <div className="window-main">
          <div className={`screen ${isLive ? 'is-live' : ''}`} style={screenStyle}>
            <span className="screen-lines" aria-hidden="true" />
            <div className="screen-top">
              <span className="screen-league">
                <SportIcon sport={game.sport} size={16} /> {game.leagueName}
              </span>
              <span className={`watch-pill watch-pill--${game.watch.status}`}>{game.watch.badge}</span>
            </div>

            {isMatch && game.home && game.away ? (
              <div className="screen-matchup">
                <div className="screen-team">
                  <TeamCrest team={game.home} size="lg" />
                  <span className="screen-team-name">{game.home.shortName}</span>
                </div>

                <div className="screen-center">
                  {isLive || isPost ? (
                    <>
                      <div className="screen-score">
                        <span>{game.home.score ?? '–'}</span>
                        <i>:</i>
                        <span>{game.away.score ?? '–'}</span>
                      </div>
                      {isLive ? (
                        <div className="screen-live">
                          <span className="live-dot" aria-hidden="true" /> LIVE · {formatLiveDetail(game)}
                        </div>
                      ) : (
                        <div className="screen-final">FINAL</div>
                      )}
                    </>
                  ) : (
                    <>
                      <span className="screen-kicker">Starts in</span>
                      <strong className="screen-countdown">
                        {formatCountdown(startMs - clock)}
                      </strong>
                      <span className="screen-time">{formatTime(game.start)} · your local time</span>
                    </>
                  )}
                </div>

                <div className="screen-team">
                  <TeamCrest team={game.away} size="lg" />
                  <span className="screen-team-name">{game.away.shortName}</span>
                </div>
              </div>
            ) : (
              <div className="screen-event">
                <span className="screen-kicker">
                  {game.league} · {game.sportLabel}
                </span>
                <h2>{game.title}</h2>
                <span className="screen-event-time">
                  {isLive
                    ? `LIVE · ${formatLiveDetail(game)}`
                    : isPost
                      ? 'FINAL'
                      : formatCountdown(startMs - clock)}
                </span>
              </div>
            )}

            <div className="screen-bottom">
              <div className={`screen-finder screen-finder--${game.watch.status}`}>
                <span className="screen-finder-icon">
                  {game.watch.status === 'official' ? (
                    <Radar size={17} aria-hidden="true" />
                  ) : (
                    <Zap size={17} aria-hidden="true" />
                  )}
                </span>
                <span className="screen-finder-copy">
                  <b>{finderTitle}</b>
                  <small>{finderSub}</small>
                </span>
              </div>
              {!isLive && !isPost && (
                <span className="screen-relative">{relativeStart(game.start, clock)}</span>
              )}
            </div>
          </div>

          <div className="window-title-row">
            <div>
              <span className="window-league">
                {game.league} · {game.sportLabel}
              </span>
              <h2 id="match-window-title">{game.title}</h2>
            </div>
            <div className="window-status">
              {isLive ? (
                <span className="status-live">
                  <span className="live-dot" aria-hidden="true" /> LIVE · {formatLiveDetail(game)}
                </span>
              ) : isPost ? (
                <span className="window-when">
                  <CalendarDays size={15} aria-hidden="true" /> Final · {whenText}
                </span>
              ) : (
                <span className="window-when">
                  <CalendarDays size={15} aria-hidden="true" /> {whenText}
                </span>
              )}
            </div>
          </div>

          {isMatch && game.home && game.away && (
            <div className="window-favs" aria-label="Favorite teams">
              <span className="window-favs-label">
                <Star size={13} aria-hidden="true" /> Favorite teams
              </span>
              {[game.home, game.away].map((team) => {
                const favorite = isFavorite(game.sport, team.name);
                return (
                  <button
                    key={`${team.abbr}-${team.name}`}
                    type="button"
                    className={`follow-chip ${favorite ? 'is-on' : ''}`}
                    aria-pressed={favorite}
                    aria-label={
                      favorite ? `Remove ${team.name} from favorites` : `Add ${team.name} to favorites`
                    }
                    onClick={() => onToggleFavorite(team, game)}
                  >
                    <Star size={13} fill={favorite ? 'currentColor' : 'none'} aria-hidden="true" />
                    <span>{team.shortName}</span>
                  </button>
                );
              })}
            </div>
          )}

          <div className="window-actions">
            <a
              className="btn btn-primary btn-lg"
              href={game.watch.primary.url}
              target="_blank"
              rel="noopener noreferrer"
            >
              <Play size={17} fill="currentColor" aria-hidden="true" />
              <span>{primaryCtaLabel(game)}</span>
              <ArrowUpRight size={16} aria-hidden="true" />
            </a>
            {listenOption && (
              <a
                className="btn btn-ghost btn-lg"
                href={listenOption.url}
                target="_blank"
                rel="noopener noreferrer"
              >
                <Headphones size={17} aria-hidden="true" /> Listen live
              </a>
            )}
            <button
              type="button"
              className="icon-btn"
              onClick={handleCalendar}
              title="Add to calendar"
              aria-label="Add this game to your calendar"
            >
              <CalendarPlus size={19} aria-hidden="true" />
            </button>
            <button
              type="button"
              className="icon-btn"
              onClick={() => void handleShare()}
              title="Copy link to this game"
              aria-label="Share this game"
            >
              <Share2 size={19} aria-hidden="true" />
            </button>
          </div>

          {game.watch.status === 'official' && !isPost && (
            <div className="notice notice--scan">
              <Radar size={18} aria-hidden="true" />
              <p>
                <b>FreeFinder has not found a free stream for this game yet.</b> We only send you to
                official sources, and we keep scanning until the game ends. Use the options below to
                check official listings.
              </p>
            </div>
          )}

          <section className="options-section" aria-labelledby="watch-options-title">
            <div className="options-head">
              <h3 id="watch-options-title">
                {isPost ? 'Highlights, replays & info' : 'Ways to watch & listen'}
              </h3>
              <span>{game.watch.options.length} options</span>
            </div>
            <ul className="options-list">
              {game.watch.options.map((option, index) => (
                <WatchOptionRow key={`${option.kind}-${option.url}-${index}`} option={option} />
              ))}
            </ul>
            <p className="options-note">
              <Info size={14} aria-hidden="true" />
              Free options depend on your country and the broadcaster’s rights. OpenPlay only links to
              official sources and never hosts or restreams a game.
            </p>
          </section>
        </div>

        <aside className="window-side">
          <AdSlot variant="window" />

          <section className="info-card">
            <h3>Match info</h3>
            <dl className="info-list">
              <div>
                <dt>
                  <CalendarDays size={14} aria-hidden="true" /> Start
                </dt>
                <dd>
                  {whenText}
                  <small>Times use your device’s time zone.</small>
                </dd>
              </div>
              {isLive && (
                <div>
                  <dt>
                    <Radar size={14} aria-hidden="true" /> Status
                  </dt>
                  <dd>
                    <span className="status-live">
                      <span className="live-dot" aria-hidden="true" /> LIVE · {formatLiveDetail(game)}
                    </span>
                  </dd>
                </div>
              )}
              <div>
                <dt>
                  <Trophy size={14} aria-hidden="true" /> Competition
                </dt>
                <dd>{game.leagueName}</dd>
              </div>
              <div>
                <dt>
                  <MapPin size={14} aria-hidden="true" /> Venue
                </dt>
                <dd>
                  {game.venue || 'Venue to be confirmed'}
                  {game.location ? <small>{game.location}</small> : null}
                </dd>
              </div>
              <div>
                <dt>
                  <Tv size={14} aria-hidden="true" /> Listed on
                </dt>
                <dd>{game.broadcasts.length > 0 ? game.broadcasts.join(', ') : 'No TV listing published yet'}</dd>
              </div>
              {isMatch && game.home && game.away && (game.home.record || game.away.record) && (
                <div>
                  <dt>
                    <BarChart3 size={14} aria-hidden="true" /> Records
                  </dt>
                  <dd>
                    {game.home.abbr} {game.home.record || '—'} · {game.away.abbr} {game.away.record || '—'}
                  </dd>
                </div>
              )}
            </dl>
          </section>

          <section className="finder-card">
            <div className="finder-card-head">
              <span className="scan-state">
                <span className="live-dot" aria-hidden="true" /> FREE FINDER
              </span>
              <span>
                {lastScanAt
                  ? `Checked ${new Date(lastScanAt).toLocaleTimeString(undefined, {
                      hour: 'numeric',
                      minute: '2-digit',
                      second: '2-digit',
                    })}`
                  : 'Auto scan on'}
              </span>
            </div>
            <p>
              <b>{game.watch.label}.</b> {game.watch.summary}
            </p>
            <div className="finder-card-foot">
              <Radar size={14} aria-hidden="true" /> FreeFinder rescans about every 30 seconds. Results
              refresh while this window is open.
            </div>
          </section>
        </aside>
      </div>
    </ModalShell>
  );
}

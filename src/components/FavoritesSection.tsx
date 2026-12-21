import { useMemo, type CSSProperties } from 'react';
import { ArrowRight, ArrowUpRight, Star, X } from 'lucide-react';
import { SPORT_COLORS, SPORT_LABELS } from '../data';
import { favoriteTeamId, type FavoriteTeam } from '../favorites';
import type { Game } from '../types';
import { formatLiveDetail, formatTime, initials, relativeStart } from '../utils';
import { SportIcon } from './SportIcon';

interface FavoritesSectionProps {
  favorites: FavoriteTeam[];
  games: Game[];
  now: Date;
  onRemove: (id: string) => void;
  onPickTeam: (name: string) => void;
  onOpen: (game: Game) => void;
  onBrowse: () => void;
}

const MAX_FAVORITE_GAMES = 6;

export function FavoritesSection({
  favorites,
  games,
  now,
  onRemove,
  onPickTeam,
  onOpen,
  onBrowse,
}: FavoritesSectionProps) {
  const favoriteIds = useMemo(() => new Set(favorites.map((item) => item.id)), [favorites]);

  const favoriteGames = useMemo(() => {
    return games
      .filter((game) => {
        if (game.kind !== 'match' || !game.home || !game.away) return false;
        return (
          favoriteIds.has(favoriteTeamId(game.sport, game.home.name)) ||
          favoriteIds.has(favoriteTeamId(game.sport, game.away.name))
        );
      })
      .sort((a, b) => {
        const liveDiff = (a.status.state === 'in' ? 0 : 1) - (b.status.state === 'in' ? 0 : 1);
        if (liveDiff !== 0) return liveDiff;
        return new Date(a.start).getTime() - new Date(b.start).getTime();
      });
  }, [games, favoriteIds]);

  const shownGames = favoriteGames.slice(0, MAX_FAVORITE_GAMES);

  const idleTeams = useMemo(() => {
    if (favorites.length === 0) return [];
    const activeIds = new Set<string>();
    for (const game of favoriteGames) {
      if (game.home) activeIds.add(favoriteTeamId(game.sport, game.home.name));
      if (game.away) activeIds.add(favoriteTeamId(game.sport, game.away.name));
    }
    return favorites.filter((item) => !activeIds.has(item.id));
  }, [favoriteGames, favorites]);

  return (
    <section className="favorites-section container" id="favorites" aria-labelledby="favorites-title">
      <div className={`favorites-shell ${favorites.length === 0 ? 'is-empty' : ''}`}>
        <div className="favorites-head">
          <div>
            <span className="section-kicker">
              <Star size={13} aria-hidden="true" /> Favorites
            </span>
            <h2 id="favorites-title">Your teams</h2>
            <p>Follow the teams you like. Their live and upcoming games show here first.</p>
          </div>
          {favorites.length > 0 && (
            <span className="fav-count">
              <Star size={12} fill="currentColor" aria-hidden="true" />
              {favorites.length} {favorites.length === 1 ? 'team' : 'teams'}
            </span>
          )}
        </div>

        {favorites.length === 0 ? (
          <div className="fav-empty">
            <span className="fav-empty-icon" aria-hidden="true">
              <Star size={20} />
            </span>
            <p>
              <b>No favorite teams yet.</b> Tap the star beside any team on a game card or in a
              match window. Your favorites are saved on this device. No account needed.
            </p>
            <button type="button" className="btn btn-ghost btn-small" onClick={onBrowse}>
              Find a team <ArrowRight size={14} aria-hidden="true" />
            </button>
          </div>
        ) : (
          <>
            <div className="fav-teams" aria-label="Favorite teams">
              {favorites.map((team) => (
                <div
                  className="fav-team"
                  key={team.id}
                  style={{ '--accent': SPORT_COLORS[team.sport] } as CSSProperties}
                >
                  <button
                    type="button"
                    className="fav-team-main"
                    onClick={() => onPickTeam(team.name)}
                    title={`Show ${team.name} games in the schedule`}
                  >
                    <span className="fav-team-logo">
                      {team.logo ? (
                        <img src={team.logo} alt="" loading="lazy" />
                      ) : (
                        initials(team.name)
                      )}
                    </span>
                    <span className="fav-team-copy">
                      <b>{team.name}</b>
                      <small>{SPORT_LABELS[team.sport]}</small>
                    </span>
                  </button>
                  <button
                    type="button"
                    className="fav-team-remove"
                    onClick={() => onRemove(team.id)}
                    aria-label={`Remove ${team.name} from favorites`}
                    title="Remove from favorites"
                  >
                    <X size={14} aria-hidden="true" />
                  </button>
                </div>
              ))}
            </div>

            {shownGames.length > 0 ? (
              <div className="fav-games" aria-label="Games for your favorite teams">
                {shownGames.map((game) => {
                  const isLive = game.status.state === 'in';
                  return (
                    <button
                      key={game.id}
                      type="button"
                      className="fav-game"
                      style={{ '--accent': SPORT_COLORS[game.sport] } as CSSProperties}
                      onClick={() => onOpen(game)}
                      aria-label={`Open match window for ${game.title}, ${game.league}`}
                    >
                      <span className="fav-game-icon" aria-hidden="true">
                        <SportIcon sport={game.sport} size={16} />
                      </span>
                      <span className="fav-game-copy">
                        <b>{game.title}</b>
                        <small>
                          {game.league} ·{' '}
                          {isLive
                            ? `Live now · ${formatLiveDetail(game)}`
                            : `${formatTime(game.start)} · ${relativeStart(game.start, now.getTime())}`}
                        </small>
                      </span>
                      <span className={`watch-pill watch-pill--${game.watch.status}`}>
                        {game.watch.badge}
                      </span>
                      <ArrowUpRight size={16} aria-hidden="true" />
                    </button>
                  );
                })}
              </div>
            ) : (
              <p className="fav-no-games">
                No games in the next 8 days for your favorite teams. FreeFinder will show them here
                as soon as a fixture appears.
              </p>
            )}

            {idleTeams.length > 0 && shownGames.length > 0 && (
              <p className="fav-idle">
                No games in the next 8 days for {idleTeams.map((team) => team.name).join(', ')}.
              </p>
            )}
            {favoriteGames.length > shownGames.length && (
              <p className="fav-more">
                Showing the next {shownGames.length} of {favoriteGames.length} games. Tap a team to
                see all of its games in the schedule.
              </p>
            )}
          </>
        )}
      </div>
    </section>
  );
}

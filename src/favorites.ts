import { useCallback, useEffect, useState, type Dispatch, type SetStateAction } from 'react';
import type { SportKey, Team } from './types';

export const FAVORITES_STORAGE_KEY = 'openplay:favorites:v1';

export interface FavoriteTeam {
  id: string;
  name: string;
  shortName: string;
  abbr: string;
  sport: SportKey;
  logo: string | null;
  color: string | null;
  league: string;
}

const SPORT_KEYS: SportKey[] = [
  'soccer',
  'football',
  'basketball',
  'hockey',
  'baseball',
  'tennis',
  'golf',
  'mma',
  'racing',
];

/** Stable key so the same team is one favorite across leagues and competitions. */
export function favoriteTeamId(sport: SportKey, teamName: string): string {
  const slug = teamName
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return `${sport}:${slug}`;
}

export function favoriteFromTeam(team: Team, sport: SportKey, league: string): FavoriteTeam {
  return {
    id: favoriteTeamId(sport, team.name),
    name: team.name,
    shortName: team.shortName || team.name,
    abbr: team.abbr || '',
    sport,
    logo: team.logo,
    color: team.color,
    league,
  };
}

/**
 * Accepts favorites from local storage or from the account API and returns
 * only clean, safe entries. Unknown fields and unsafe image URLs are dropped.
 */
export function normalizeFavorites(value: unknown): FavoriteTeam[] {
  if (!Array.isArray(value)) return [];
  const cleaned: FavoriteTeam[] = [];
  for (const item of value) {
    if (!item || typeof item !== 'object') continue;
    const raw = item as Record<string, unknown>;
    if (typeof raw.name !== 'string' || !raw.name.trim()) continue;
    if (typeof raw.sport !== 'string' || !SPORT_KEYS.includes(raw.sport as SportKey)) continue;
    const sport = raw.sport as SportKey;
    const name = raw.name.trim().slice(0, 80);
    const logo =
      typeof raw.logo === 'string' &&
      raw.logo.length <= 500 &&
      /^https?:\/\/[^\s]+$/i.test(raw.logo.trim())
        ? raw.logo.trim()
        : null;
    const color =
      typeof raw.color === 'string' && /^[0-9a-f]{6}$/i.test(raw.color.trim())
        ? raw.color.trim().toLowerCase()
        : null;
    const favorite: FavoriteTeam = {
      id: favoriteTeamId(sport, name),
      name,
      shortName:
        typeof raw.shortName === 'string' && raw.shortName.trim()
          ? raw.shortName.trim().slice(0, 60)
          : name,
      abbr: typeof raw.abbr === 'string' ? raw.abbr.trim().slice(0, 8).toUpperCase() : '',
      sport,
      logo,
      color,
      league: typeof raw.league === 'string' ? raw.league.trim().slice(0, 60) : '',
    };
    if (!cleaned.some((existing) => existing.id === favorite.id)) cleaned.push(favorite);
  }
  return cleaned.slice(0, 100);
}

/** Combine two favorite lists without duplicates. The first list keeps its order. */
export function mergeFavoriteLists(first: FavoriteTeam[], second: FavoriteTeam[]): FavoriteTeam[] {
  const merged = new Map<string, FavoriteTeam>();
  for (const item of first) {
    if (!merged.has(item.id)) merged.set(item.id, item);
  }
  for (const item of second) {
    if (!merged.has(item.id)) merged.set(item.id, item);
  }
  return [...merged.values()].slice(0, 100);
}

function loadLocalFavorites(): FavoriteTeam[] {
  try {
    const raw = window.localStorage.getItem(FAVORITES_STORAGE_KEY);
    if (!raw) return [];
    return normalizeFavorites(JSON.parse(raw));
  } catch {
    return [];
  }
}

export function useFavorites(): {
  favorites: FavoriteTeam[];
  replaceFavorites: Dispatch<SetStateAction<FavoriteTeam[]>>;
  isFavorite: (sport: SportKey, teamName: string) => boolean;
  toggleFavorite: (team: Team, sport: SportKey, league: string) => boolean;
  removeFavorite: (id: string) => void;
} {
  const [favorites, setFavorites] = useState<FavoriteTeam[]>(loadLocalFavorites);

  useEffect(() => {
    try {
      window.localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(favorites));
    } catch {
      // Private mode or full storage: favorites still work for this visit.
    }
  }, [favorites]);

  useEffect(() => {
    function onStorage(event: StorageEvent) {
      if (event.key === FAVORITES_STORAGE_KEY) setFavorites(loadLocalFavorites());
    }
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const isFavorite = useCallback(
    (sport: SportKey, teamName: string) => {
      const id = favoriteTeamId(sport, teamName);
      return favorites.some((item) => item.id === id);
    },
    [favorites],
  );

  const toggleFavorite = useCallback(
    (team: Team, sport: SportKey, league: string): boolean => {
      const id = favoriteTeamId(sport, team.name);
      const exists = favorites.some((item) => item.id === id);
      if (exists) {
        setFavorites((previous) => previous.filter((item) => item.id !== id));
        return false;
      }
      setFavorites((previous) => {
        if (previous.some((item) => item.id === id)) return previous;
        return [...previous, favoriteFromTeam(team, sport, league)];
      });
      return true;
    },
    [favorites],
  );

  const removeFavorite = useCallback((id: string) => {
    setFavorites((previous) => previous.filter((item) => item.id !== id));
  }, []);

  return {
    favorites,
    replaceFavorites: setFavorites,
    isFavorite,
    toggleFavorite,
    removeFavorite,
  };
}

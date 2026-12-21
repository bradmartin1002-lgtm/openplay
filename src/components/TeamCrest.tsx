import { useEffect, useState, type CSSProperties } from 'react';
import type { Team } from '../types';
import { initials } from '../utils';

interface TeamCrestProps {
  team: Team;
  size?: 'md' | 'lg';
}

export function TeamCrest({ team, size = 'md' }: TeamCrestProps) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [team.logo]);

  return (
    <span
      className={`crest crest--${size}`}
      style={{ '--crest-color': `#${team.color || '2a4b42'}` } as CSSProperties}
      aria-hidden="true"
    >
      {team.logo && !failed ? (
        <img src={team.logo} alt="" loading="lazy" draggable={false} onError={() => setFailed(true)} />
      ) : (
        <span className="crest-fallback">{initials(team.shortName || team.name)}</span>
      )}
    </span>
  );
}

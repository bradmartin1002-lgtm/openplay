interface LogoProps {
  compact?: boolean;
  href?: string;
}

export function Logo({ compact = false, href = '#top' }: LogoProps) {
  return (
    <a className="brand" href={href} aria-label="OpenPlay home">
      <span className="brand-mark" aria-hidden="true">
        <svg viewBox="0 0 32 32" width="32" height="32">
          <path d="M11 7.2v17.6L25.2 16z" fill="currentColor" />
        </svg>
        <span className="brand-ping" />
      </span>
      {!compact && (
        <span className="brand-text">
          <span className="brand-name">
            OPEN<span>PLAY</span>
          </span>
          <span className="brand-sub">Live sport finder</span>
        </span>
      )}
    </a>
  );
}

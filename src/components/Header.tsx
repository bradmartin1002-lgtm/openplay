import type { MouseEvent } from 'react';
import { Download, Tv, User } from 'lucide-react';
import { Logo } from './Logo';

interface HeaderProps {
  liveCount: number;
  onOpenLounge: () => void;
  accountName: string | null;
  onOpenAccount: () => void;
  canInstall: boolean;
  onInstall: () => void;
  onNavigate?: (hash: string) => boolean;
}

const NAV_LINKS = [
  { href: '#games', label: 'Games' },
  { href: '#favorites', label: 'Favorites' },
  { href: '#free-tv', label: 'Free TV' },
  { href: '#highlights', label: 'Highlights' },
  { href: '#how-it-works', label: 'How it works' },
];

export function Header({
  liveCount,
  onOpenLounge,
  accountName,
  onOpenAccount,
  canInstall,
  onInstall,
  onNavigate,
}: HeaderProps) {
  function follow(event: MouseEvent<HTMLAnchorElement>, hash: string) {
    if (onNavigate?.(hash)) event.preventDefault();
  }

  return (
    <header className="site-header">
      <div className="container header-inner">
        <Logo />
        <nav className="main-nav" aria-label="Main navigation">
          {NAV_LINKS.map((link) => (
            <a key={link.href} href={link.href} onClick={(event) => follow(event, link.href)}>
              {link.label}
            </a>
          ))}
        </nav>
        <div className="header-actions">
          {liveCount > 0 && (
            <a className="live-pill is-live" href="#live-now" onClick={(event) => follow(event, '#live-now')}>
              <span className="live-dot" aria-hidden="true" />
              <span>{liveCount} live now</span>
            </a>
          )}
          {canInstall && (
            <button
              type="button"
              className="header-icon-btn header-install-btn"
              onClick={onInstall}
              aria-label="Install OpenPlay app"
              title="Install app"
            >
              <Download size={17} aria-hidden="true" />
            </button>
          )}
          <button
            type="button"
            className={`account-btn ${accountName ? 'is-signed-in' : ''}`}
            onClick={onOpenAccount}
            aria-label={accountName ? `Account for ${accountName}` : 'Sign in or create an account'}
            title={accountName ? `Signed in as ${accountName}` : 'Sign in'}
          >
            {accountName ? (
              <span className="account-btn-avatar" aria-hidden="true">
                {accountName.slice(0, 1).toUpperCase()}
              </span>
            ) : (
              <User size={16} aria-hidden="true" />
            )}
            <span className="account-btn-label">{accountName || 'Sign in'}</span>
          </button>
          <button
            type="button"
            className="btn btn-lime btn-small header-tv-btn"
            onClick={onOpenLounge}
            aria-label="Open free TV lounge"
          >
            <Tv size={16} aria-hidden="true" />
            <span>Free TV</span>
          </button>
        </div>
      </div>
    </header>
  );
}

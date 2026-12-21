import { Download, Tv, User } from 'lucide-react';
import { Logo } from './Logo';

interface HeaderProps {
  liveCount: number;
  onOpenLounge: () => void;
  accountName: string | null;
  onOpenAccount: () => void;
  canInstall: boolean;
  onInstall: () => void;
}

export function Header({
  liveCount,
  onOpenLounge,
  accountName,
  onOpenAccount,
  canInstall,
  onInstall,
}: HeaderProps) {
  return (
    <header className="site-header">
      <div className="container header-inner">
        <Logo />
        <nav className="main-nav" aria-label="Main navigation">
          <a href="#games">Games</a>
          <a href="#favorites">Favorites</a>
          <a href="#free-tv">Free TV</a>
          <a href="#highlights">Highlights</a>
          <a href="#how-it-works">How it works</a>
        </nav>
        <div className="header-actions">
          <a className={`live-pill ${liveCount > 0 ? 'is-live' : ''}`} href="#live-now">
            <span className="live-dot" aria-hidden="true" />
            <span>{liveCount > 0 ? `${liveCount} live now` : 'Live radar on'}</span>
          </a>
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

import { useState, type FormEvent } from 'react';
import {
  AlertCircle,
  Check,
  Download,
  Eye,
  EyeOff,
  LoaderCircle,
  Lock,
  LogOut,
  ShieldCheck,
  Smartphone,
  Star,
  User,
} from 'lucide-react';
import type { AccountUser, SyncState } from '../auth';
import { ModalShell } from './ModalShell';

interface AuthModalProps {
  account: AccountUser | null;
  checking: boolean;
  syncState: SyncState;
  favoriteCount: number;
  canInstall: boolean;
  isStandalone: boolean;
  onInstall: () => void;
  onClose: () => void;
  onSignIn: (username: string, password: string) => Promise<AccountUser>;
  onRegister: (username: string, password: string) => Promise<AccountUser>;
  onSignedIn: (user: AccountUser, created: boolean) => void;
  onSignOut: () => Promise<void>;
  onManageFavorites: () => void;
}

const USERNAME_PATTERN = /^[a-zA-Z0-9][a-zA-Z0-9_.-]{2,19}$/;

function memberSince(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString(undefined, { month: 'short', year: 'numeric' });
}

function SyncRow({ state }: { state: SyncState }) {
  if (state === 'saving') {
    return (
      <div className="account-sync" role="status">
        <LoaderCircle className="spin" size={15} aria-hidden="true" /> Saving favorites…
      </div>
    );
  }
  if (state === 'saved') {
    return (
      <div className="account-sync account-sync--saved" role="status">
        <Check size={15} aria-hidden="true" /> Favorites synced to your account
      </div>
    );
  }
  if (state === 'error') {
    return (
      <div className="account-sync account-sync--error" role="status">
        <AlertCircle size={15} aria-hidden="true" /> Could not reach the server. Favorites are saved on
        this device and will sync when the connection returns.
      </div>
    );
  }
  return (
    <div className="account-sync" role="status">
      <ShieldCheck size={15} aria-hidden="true" /> Favorites sync is on
    </div>
  );
}

function InstallCard({
  canInstall,
  isStandalone,
  onInstall,
}: {
  canInstall: boolean;
  isStandalone: boolean;
  onInstall: () => void;
}) {
  return (
    <div className="install-card">
      <div className="install-head">
        <Smartphone size={16} aria-hidden="true" />
        <h3>Use OpenPlay as an app</h3>
      </div>
      {isStandalone ? (
        <p>You are using the installed app. Ads and favorites work the same way.</p>
      ) : (
        <>
          {canInstall && (
            <button type="button" className="btn btn-primary btn-small" onClick={onInstall}>
              <Download size={15} aria-hidden="true" /> Install app
            </button>
          )}
          <ul>
            <li>
              <b>Android or Pixel:</b> open Chrome, tap the menu (⋮), then Install app.
            </li>
            <li>
              <b>iPhone or iPad:</b> open in Safari, tap Share, then Add to Home Screen.
            </li>
            <li>
              <b>Tablet or computer:</b> tap the install icon in the address bar.
            </li>
          </ul>
        </>
      )}
    </div>
  );
}

export function AuthModal({
  account,
  checking,
  syncState,
  favoriteCount,
  canInstall,
  isStandalone,
  onInstall,
  onClose,
  onSignIn,
  onRegister,
  onSignedIn,
  onSignOut,
  onManageFavorites,
}: AuthModalProps) {
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [signOutBusy, setSignOutBusy] = useState(false);

  function switchMode(next: 'signin' | 'signup') {
    if (busy || next === mode) return;
    setMode(next);
    setPassword('');
    setError(null);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setError(null);
    const name = username.trim();
    if (!USERNAME_PATTERN.test(name)) {
      setError('Use 3–20 letters, numbers, dots, dashes or underscores. Start with a letter or number.');
      return;
    }
    if (mode === 'signup' && password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }
    if (!password) {
      setError('Enter your password.');
      return;
    }
    setBusy(true);
    try {
      const next = mode === 'signin' ? await onSignIn(name, password) : await onRegister(name, password);
      onSignedIn(next, mode === 'signup');
      setPassword('');
      onClose();
    } catch (submitError) {
      setError(
        submitError instanceof Error ? submitError.message : 'Something went wrong. Please try again.',
      );
    } finally {
      setBusy(false);
    }
  }

  async function handleSignOut() {
    if (signOutBusy) return;
    setSignOutBusy(true);
    await onSignOut();
    setSignOutBusy(false);
    setMode('signin');
    onClose();
  }

  const eyebrow = account ? `Account · ${account.username}` : 'OpenPlay account';

  return (
    <ModalShell
      eyebrow={eyebrow}
      labelledBy="account-title"
      onClose={onClose}
      className="account-window"
    >
      {checking && !account ? (
        <div className="auth-loading" role="status">
          <LoaderCircle className="spin" size={18} aria-hidden="true" /> Checking your account…
        </div>
      ) : account ? (
        <div className="account-panel">
          <div className="account-hero">
            <span className="account-avatar" aria-hidden="true">
              {account.username.slice(0, 1).toUpperCase()}
            </span>
            <div>
              <span className="window-league">Signed in</span>
              <h2 id="account-title">{account.username}</h2>
              {memberSince(account.createdAt) && <p>Member since {memberSince(account.createdAt)}</p>}
            </div>
          </div>

          <SyncRow state={syncState} />

          <div className="account-stats">
            <Star size={16} fill="currentColor" aria-hidden="true" />
            <span>
              <b>{favoriteCount}</b> {favoriteCount === 1 ? 'favorite team' : 'favorite teams'} saved to
              your account
            </span>
          </div>

          <div className="account-actions">
            <button
              type="button"
              className="btn btn-lime btn-lg"
              onClick={() => {
                onClose();
                onManageFavorites();
              }}
            >
              <Star size={16} aria-hidden="true" /> Manage favorites
            </button>
            <button
              type="button"
              className="btn btn-ghost btn-lg"
              onClick={() => void handleSignOut()}
              disabled={signOutBusy}
            >
              {signOutBusy ? (
                <LoaderCircle className="spin" size={16} aria-hidden="true" />
              ) : (
                <LogOut size={16} aria-hidden="true" />
              )}
              {signOutBusy ? 'Signing out…' : 'Sign out'}
            </button>
          </div>

          <InstallCard canInstall={canInstall} isStandalone={isStandalone} onInstall={onInstall} />
        </div>
      ) : (
        <div className="auth-wrap">
          <div className="auth-intro">
            <span className="auth-icon" aria-hidden="true">
              <ShieldCheck size={21} />
            </span>
            <h2 id="account-title">
              {mode === 'signin' ? 'Sign in to OpenPlay' : 'Create your account'}
            </h2>
            <p>
              Save your favorite teams to your account and see them on your phone, tablet and
              computer.
            </p>
          </div>

          <div className="auth-tabs" role="tablist" aria-label="Account options">
            <button
              type="button"
              role="tab"
              id="auth-tab-signin"
              aria-selected={mode === 'signin'}
              aria-controls="auth-form-panel"
              className={`auth-tab ${mode === 'signin' ? 'is-active' : ''}`}
              onClick={() => switchMode('signin')}
            >
              Sign in
            </button>
            <button
              type="button"
              role="tab"
              id="auth-tab-signup"
              aria-selected={mode === 'signup'}
              aria-controls="auth-form-panel"
              className={`auth-tab ${mode === 'signup' ? 'is-active' : ''}`}
              onClick={() => switchMode('signup')}
            >
              Create account
            </button>
          </div>

          <form
            className="auth-form"
            id="auth-form-panel"
            role="tabpanel"
            aria-labelledby={mode === 'signin' ? 'auth-tab-signin' : 'auth-tab-signup'}
            onSubmit={handleSubmit}
            noValidate
          >
            <label htmlFor="auth-username">Username</label>
            <div className="auth-field">
              <User size={16} aria-hidden="true" />
              <input
                id="auth-username"
                name="username"
                type="text"
                value={username}
                onChange={(event) => {
                  setUsername(event.target.value);
                  if (error) setError(null);
                }}
                autoComplete="username"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                maxLength={20}
                placeholder="e.g. SamFan"
                disabled={busy}
                required
              />
            </div>

            <label htmlFor="auth-password">Password</label>
            <div className="auth-field">
              <Lock size={16} aria-hidden="true" />
              <input
                id="auth-password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(event) => {
                  setPassword(event.target.value);
                  if (error) setError(null);
                }}
                autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
                maxLength={128}
                placeholder={mode === 'signup' ? 'At least 8 characters' : 'Your password'}
                disabled={busy}
                required
              />
              <button
                type="button"
                className="auth-eye"
                onClick={() => setShowPassword((value) => !value)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                title={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff size={16} aria-hidden="true" /> : <Eye size={16} aria-hidden="true" />}
              </button>
            </div>

            {mode === 'signup' && (
              <p className="auth-hint">
                Username: 3–20 letters, numbers, dots, dashes or underscores. Password: at least 8
                characters.
              </p>
            )}

            {error && (
              <div className="auth-error" role="alert">
                <AlertCircle size={15} aria-hidden="true" /> <span>{error}</span>
              </div>
            )}

            <button type="submit" className="btn btn-lime btn-lg auth-submit" disabled={busy}>
              {busy ? (
                <LoaderCircle className="spin" size={17} aria-hidden="true" />
              ) : (
                <ShieldCheck size={17} aria-hidden="true" />
              )}
              {busy
                ? mode === 'signin'
                  ? 'Signing in…'
                  : 'Creating account…'
                : mode === 'signin'
                  ? 'Sign in'
                  : 'Create account'}
            </button>
          </form>

          <p className="auth-note">
            Free account. No email needed. Favorites stay on this device when you sign out. Sign in on
            another device to sync them.
          </p>
        </div>
      )}
    </ModalShell>
  );
}

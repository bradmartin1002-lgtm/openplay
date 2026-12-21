import { useEffect, useRef, useState } from 'react';
import type Hls from 'hls.js';
import {
  ArrowLeft,
  ExternalLink,
  Info,
  LoaderCircle,
  Play,
  Radar,
  ShieldCheck,
  VolumeX,
} from 'lucide-react';
import { TV_LOUNGE } from '../data';
import { AdSlot } from './AdSlot';
import { ModalShell } from './ModalShell';

interface TvLoungeProps {
  onClose: () => void;
}

type PlayerStatus = 'loading' | 'ready' | 'playing' | 'error';

export function TvLounge({ onClose }: TvLoungeProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [status, setStatus] = useState<PlayerStatus>('loading');
  const [error, setError] = useState<string | null>(null);
  const [muted, setMuted] = useState(false);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    let cancelled = false;
    let hls: Hls | null = null;

    function startPlayback() {
      if (cancelled || !video) return;
      const attempt = video.play();
      if (!attempt) {
        setStatus('playing');
        return;
      }
      attempt
        .then(() => {
          if (!cancelled) setStatus('playing');
        })
        .catch((playError: DOMException) => {
          if (cancelled) return;
          if (playError?.name === 'NotAllowedError') {
            video.muted = true;
            setMuted(true);
            video
              .play()
              .then(() => {
                if (!cancelled) setStatus('playing');
              })
              .catch(() => {
                if (!cancelled) setStatus('ready');
              });
          } else {
            setStatus('ready');
          }
        });
    }

    function onPlaying() {
      if (cancelled || !video) return;
      setMuted(video.muted);
      setStatus('playing');
    }

    function onWaiting() {
      if (!cancelled) setStatus((previous) => (previous === 'error' ? previous : 'loading'));
    }

    function onCanPlay() {
      if (!cancelled) {
        setStatus((previous) => (previous === 'playing' || previous === 'error' ? previous : 'ready'));
      }
    }

    function onVolumeChange() {
      if (!cancelled && video) setMuted(video.muted);
    }

    function onVideoError() {
      if (cancelled) return;
      setStatus('error');
      setError('The free channel did not load. Open Red Bull TV in a new tab instead.');
    }

    video.addEventListener('playing', onPlaying);
    video.addEventListener('waiting', onWaiting);
    video.addEventListener('canplay', onCanPlay);
    video.addEventListener('volumechange', onVolumeChange);
    video.addEventListener('error', onVideoError);

    async function setup() {
      if (!video) return;
      setStatus('loading');
      setError(null);

      try {
        const module = await import('hls.js');
        if (cancelled) return;
        const Hls = module.default;

        // Prefer the bundled adaptive player. Some Chromium builds report
        // native HLS support but cannot play the stream reliably.
        if (Hls.isSupported()) {
          hls = new Hls({
            enableWorker: true,
            lowLatencyMode: false,
            backBufferLength: 30,
          });
          let recovered = false;

          hls.on(Hls.Events.ERROR, (_event, data) => {
            if (!data.fatal) return;
            if (!recovered && data.type === Hls.ErrorTypes.MEDIA_ERROR) {
              recovered = true;
              hls?.recoverMediaError();
              return;
            }
            if (!recovered && data.type === Hls.ErrorTypes.NETWORK_ERROR) {
              recovered = true;
              hls?.startLoad();
              return;
            }
            if (cancelled) return;
            setStatus('error');
            setError('The free channel did not load. Open Red Bull TV in a new tab instead.');
          });

          hls.loadSource(TV_LOUNGE.hlsUrl);
          hls.attachMedia(video);
          startPlayback();
          return;
        }

        // Safari and other native-HLS browsers use this path.
        if (video.canPlayType('application/vnd.apple.mpegurl')) {
          video.src = TV_LOUNGE.hlsUrl;
          startPlayback();
          return;
        }

        throw new Error('This browser cannot play the free channel. Open Red Bull TV in a new tab.');
      } catch (setupError) {
        if (cancelled) return;
        setStatus('error');
        setError(
          setupError instanceof Error
            ? setupError.message
            : 'The free channel did not load. Open Red Bull TV in a new tab instead.',
        );
      }
    }

    void setup();

    return () => {
      cancelled = true;
      video.removeEventListener('playing', onPlaying);
      video.removeEventListener('waiting', onWaiting);
      video.removeEventListener('canplay', onCanPlay);
      video.removeEventListener('volumechange', onVolumeChange);
      video.removeEventListener('error', onVideoError);
      try {
        video.pause();
      } catch {
        // The video element may already be detached.
      }
      hls?.destroy();
      video.removeAttribute('src');
      try {
        video.load();
      } catch {
        // Ignore cleanup errors from detached media elements.
      }
    };
  }, []);

  function manualPlay() {
    const video = videoRef.current;
    if (!video) return;
    video
      .play()
      .then(() => setStatus('playing'))
      .catch(() => setStatus('ready'));
  }

  return (
    <ModalShell
      eyebrow="Free TV lounge · Official live channel"
      labelledBy="lounge-title"
      onClose={onClose}
      className="match-window lounge-window"
    >
      <div className="window-body">
        <div className="window-main">
          <div className="lounge-player">
            <video
              ref={videoRef}
              className="lounge-video"
              controls
              playsInline
              preload="auto"
              aria-label="Red Bull TV live stream"
            />

            {status === 'loading' && (
              <div className="lounge-overlay lounge-overlay--loading" aria-live="polite">
                <LoaderCircle className="spin" size={28} aria-hidden="true" />
                <span>Tuning in to Red Bull TV…</span>
              </div>
            )}

            {status === 'ready' && (
              <button type="button" className="lounge-big-play" onClick={manualPlay} aria-label="Play Red Bull TV">
                <Play size={28} fill="currentColor" aria-hidden="true" />
              </button>
            )}

            {status === 'error' && (
              <div className="lounge-overlay lounge-overlay--error" role="alert">
                <strong>The channel did not start here.</strong>
                <p>{error}</p>
                <a className="btn btn-lime" href={TV_LOUNGE.pageUrl} target="_blank" rel="noopener noreferrer">
                  Open Red Bull TV <ExternalLink size={15} aria-hidden="true" />
                </a>
              </div>
            )}

            {status === 'playing' && muted && (
              <div className="lounge-muted">
                <VolumeX size={14} aria-hidden="true" /> Muted to start — use the volume control to unmute
              </div>
            )}

            <span className="lounge-live-tag">
              <span className="live-dot" aria-hidden="true" /> LIVE · FREE CHANNEL
            </span>
          </div>

          <div className="window-title-row">
            <div>
              <span className="window-league">{TV_LOUNGE.eyebrow} · Official channel</span>
              <h2 id="lounge-title">{TV_LOUNGE.name}</h2>
            </div>
            <div className="window-status">
              <span className="status-live">
                <span className="live-dot" aria-hidden="true" /> FREE · 24/7
              </span>
            </div>
          </div>

          <p className="lounge-tagline">{TV_LOUNGE.tagline}</p>

          <div className="window-actions">
            <a
              className="btn btn-primary btn-lg"
              href={TV_LOUNGE.pageUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              <ExternalLink size={17} aria-hidden="true" /> Open on Red Bull TV
            </a>
            <button type="button" className="btn btn-ghost btn-lg" onClick={onClose}>
              <ArrowLeft size={17} aria-hidden="true" /> Back to the schedule
            </button>
          </div>

          <div className="notice notice--info">
            <Info size={18} aria-hidden="true" />
            <p>
              <b>This is a free live channel, not the selected match.</b> For a specific game, close
              this window and open its match window to see official viewing options. Channel
              availability and programme schedule can vary by country.
            </p>
          </div>

          <section className="options-section lounge-quality">
            <div className="options-head">
              <h3>Built for a smooth picture</h3>
              <span>Adaptive quality</span>
            </div>
            <p>
              The player adapts to your connection and picks the best stream your device can handle.
              Use the full-screen button in the player controls for the biggest picture. The stream
              comes directly from Red Bull’s official channel.
            </p>
          </section>
        </div>

        <aside className="window-side">
          <AdSlot variant="window" />

          <section className="info-card">
            <h3>Channel info</h3>
            <dl className="info-list">
              <div>
                <dt>
                  <ShieldCheck size={14} aria-hidden="true" /> Channel
                </dt>
                <dd>{TV_LOUNGE.name}</dd>
              </div>
              <div>
                <dt>
                  <Radar size={14} aria-hidden="true" /> Cost
                </dt>
                <dd>
                  Free, no account needed
                  <small>Supported by advertising on the official channel.</small>
                </dd>
              </div>
              <div>
                <dt>
                  <Play size={14} aria-hidden="true" /> What is on
                </dt>
                <dd>Action sports, motorsport, outdoor adventure and documentaries.</dd>
              </div>
            </dl>
          </section>

          <section className="finder-card">
            <div className="finder-card-head">
              <span className="scan-state">
                <span className="live-dot" aria-hidden="true" /> FREE FINDER
              </span>
              <span>OFFICIAL CHANNEL</span>
            </div>
            <p>
              <b>Always-on free TV.</b> {TV_LOUNGE.about}
            </p>
            <div className="finder-card-foot">
              <Radar size={14} aria-hidden="true" /> Use the match windows for game-specific streams,
              TV checks and radio.
            </div>
          </section>
        </aside>
      </div>
    </ModalShell>
  );
}

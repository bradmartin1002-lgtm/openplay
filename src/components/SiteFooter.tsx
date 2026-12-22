import type { MouseEvent } from 'react';
import { Radar, SearchCheck, ShieldCheck } from 'lucide-react';
import { Logo } from './Logo';

const STEPS = [
  {
    number: '01',
    title: 'Scans the whole week',
    body: 'FreeFinder checks 66 leagues and tours for live and upcoming games, then refreshes scores and start times about every 30 seconds.',
    icon: <Radar size={20} aria-hidden="true" />,
  },
  {
    number: '02',
    title: 'Looks for a free view',
    body: 'Each game is matched with official free streams, free-to-air TV and free radio. If nothing free is confirmed, official options still show.',
    icon: <SearchCheck size={20} aria-hidden="true" />,
  },
  {
    number: '03',
    title: 'Sends you to the source',
    body: 'Watch, listen and highlights buttons open official leagues, broadcasters and platforms in a new tab. No middleman stream, no restream, no account on OpenPlay.',
    icon: <ShieldCheck size={20} aria-hidden="true" />,
  },
];

interface SiteFooterProps {
  onNavigate?: (hash: string) => boolean;
}

export function SiteFooter({ onNavigate }: SiteFooterProps) {
  const year = new Date().getFullYear();

  function follow(event: MouseEvent<HTMLAnchorElement>, hash: string) {
    if (onNavigate?.(hash)) event.preventDefault();
  }

  return (
    <>
      <section className="how-section" id="how-it-works" aria-labelledby="how-title">
        <div className="container how-grid">
          <div className="how-intro">
            <span className="section-kicker">Behind the scan</span>
            <h2 id="how-title">How FreeFinder works</h2>
            <p>
              One always-on scanner does the boring part: it checks the schedule, looks for a free
              view, and shows you the shortest path to the official source.
            </p>
            <a className="btn btn-ghost" href="#games" onClick={(event) => follow(event, '#games')}>
              Back to the schedule
            </a>
          </div>
          <ol className="how-steps">
            {STEPS.map((step) => (
              <li className="how-step" key={step.number}>
                <span className="how-num">{step.number}</span>
                <span className="how-step-icon">{step.icon}</span>
                <div>
                  <h3>{step.title}</h3>
                  <p>{step.body}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <footer className="site-footer">
        <div className="container">
          <div className="footer-top">
            <div className="footer-brand">
              <Logo />
              <p>
                Every game. One free guide. Built for fans who want to know what is on, when it starts,
                and where the free view is.
              </p>
            </div>
            <nav className="footer-nav" aria-label="Footer navigation">
              <a href="#games" onClick={(event) => follow(event, '#games')}>
                Schedule
              </a>
              <a href="#favorites" onClick={(event) => follow(event, '#favorites')}>
                Favorites
              </a>
              <a href="#free-tv">Free TV guide</a>
              <a href="#highlights">Highlights</a>
              <a href="#how-it-works">How it works</a>
              <a href="/privacy">Privacy</a>
              <a href="#top">Back to top</a>
            </nav>
          </div>

          <div className="footer-notes">
            <p>
              <strong>Data:</strong> schedules, scores and team marks come from ESPN and official league feeds. Free streams,
              highlights, replays and channels are provided by official leagues, broadcasters and
              platforms. Availability, blackout rules and account requirements vary by country and
              can change without notice.
            </p>
            <p>
              <strong>OpenPlay</strong> is an independent guide. It is not affiliated with any league,
              team, broadcaster or streaming platform. It does not host, record or restream any video,
              and every watch or highlights link opens the official source in a new tab.
            </p>
            <p>
              <strong>As an app:</strong> OpenPlay installs from the browser on Android, Google Pixel,
              iPhone, iPad, tablets and computers. On Android or Pixel, tap the install icon or Chrome
              menu → Install app. On iPhone or iPad, open Safari, tap Share, then Add to Home Screen.
              Ads and favorites work the same way in the app.
            </p>
            <p>
              <strong>Privacy:</strong> We use a private session cookie for accounts and Google
              AdSense for advertising when enabled. Read our{' '}
              <a className="footer-inline-link" href="/privacy">
                Privacy Policy
              </a>{' '}
              for details and cookie choices. You can also contact us through the{' '}
              <a
                className="footer-inline-link"
                href="https://github.com/bradmartin1002-lgtm/openplay/issues"
                target="_blank"
                rel="noopener noreferrer"
              >
                support page
              </a>
              .
            </p>
          </div>

          <div className="footer-bottom">
            <span>© {year} OpenPlay</span>
            <span>Free for fans · Supported by advertising</span>
          </div>
        </div>
      </footer>
    </>
  );
}

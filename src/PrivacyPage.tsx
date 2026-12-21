import { ArrowLeft, ShieldCheck } from 'lucide-react';
import { Logo } from './components/Logo';

const CONTACT_URL = 'https://github.com/bradmartin1002-lgtm/openplay/issues';
const UPDATED = 'December 21, 2026';

export function PrivacyPage() {
  return (
    <div className="legal-page" id="top">
      <header className="legal-header">
        <div className="container legal-header-inner">
          <Logo href="/" />
          <a href="/" className="btn btn-ghost btn-small">
            <ArrowLeft size={15} aria-hidden="true" /> Back to OpenPlay
          </a>
        </div>
      </header>

      <main className="container legal-main">
        <span className="section-kicker">
          <ShieldCheck size={14} aria-hidden="true" /> Privacy &amp; cookies
        </span>
        <h1>Privacy Policy</h1>
        <p className="legal-updated">Last updated: {UPDATED}</p>

        <p className="legal-lede">
          OpenPlay is a free sports guide. This page explains what information the site uses, why
          it is used, and the choices you have. We keep it simple and we do not sell your personal
          information.
        </p>

        <section>
          <h2>Who runs OpenPlay</h2>
          <p>
            OpenPlay is an independent guide to live sport, start times and official ways to watch.
            It is not connected to any league, team, broadcaster or streaming service. For privacy
            questions or requests, contact the site owner through the{' '}
            <a href={CONTACT_URL} target="_blank" rel="noopener noreferrer">
              OpenPlay support page
            </a>
            .
          </p>
        </section>

        <section>
          <h2>Information we use</h2>
          <ul>
            <li>
              <strong>Account details:</strong> if you create an account, we store your username and
              a secure hash of your password. We never store your password in plain text.
            </li>
            <li>
              <strong>Favorites:</strong> teams you save are stored in your browser. If you sign in,
              they are also saved to your account so they can sync to your other devices.
            </li>
            <li>
              <strong>Session cookie:</strong> when you sign in, a private cookie keeps you signed
              in. It is required for your account to work.
            </li>
            <li>
              <strong>Basic technical data:</strong> like most websites, our hosting provider may
              record standard request details such as IP address, browser type and time of visit for
              security and reliability. Our sign-in rate limiter keeps short-lived request counts in
              memory to stop password guessing.
            </li>
          </ul>
        </section>

        <section>
          <h2>How we use information</h2>
          <p>
            We use this information to run the guide, keep your favorites, protect accounts, fix
            errors and understand which pages work. We do not sell your personal information. We do
            not use your account details for advertising targeting.
          </p>
        </section>

        <section>
          <h2>Cookies and advertising</h2>
          <p>
            OpenPlay is supported by advertising and stays free to use. When ads are active, we use
            Google AdSense and its partners. Google and its partners may use cookies, device
            identifiers and similar technologies to show ads, measure ad performance and prevent
            fraud. Some ads may be personalized based on your visits to this and other sites.
          </p>
          <p>
            For visitors in the European Economic Area, the United Kingdom and Switzerland, a
            Google-certified consent message asks for your choices before personalized ads are used.
            Visitors in applicable US states can use the privacy choices shown in the consent
            message, including opt-out links where required. Google's messages are provided through
            AdSense and appear automatically when enabled.
          </p>
          <p>
            You can learn more and manage ad personalization from Google:
          </p>
          <ul>
            <li>
              <a href="https://policies.google.com/technologies/ads" target="_blank" rel="noopener noreferrer">
                How Google uses cookies in advertising
              </a>
            </li>
            <li>
              <a href="https://policies.google.com/privacy" target="_blank" rel="noopener noreferrer">
                Google Privacy Policy
              </a>
            </li>
            <li>
              <a href="https://adssettings.google.com/" target="_blank" rel="noopener noreferrer">
                Google Ads Settings
              </a>
            </li>
          </ul>
          <p>
            You can also block or delete cookies in your browser settings. If you block essential
            cookies, signing in and favorites sync will not work.
          </p>
        </section>

        <section>
          <h2>Third-party services</h2>
          <ul>
            <li>
              <strong>MongoDB Atlas</strong> stores account and favorites data for OpenPlay.
            </li>
            <li>
              <strong>Render</strong> hosts the website and runs the server.
            </li>
            <li>
              <strong>ESPN</strong> provides sports schedules, scores and team information.
            </li>
            <li>
              <strong>Google AdSense</strong> provides advertising and consent messages when
              enabled.
            </li>
            <li>
              Watch, listen, highlights and TV links open official league, broadcaster or platform
              websites in a new tab. Those sites have their own privacy policies.
            </li>
          </ul>
        </section>

        <section>
          <h2>Keeping your information safe</h2>
          <p>
            Passwords are stored as salted scrypt hashes. Session cookies are private to the site,
            limited to sending with requests, and marked secure on HTTPS. The live site uses HTTPS.
            No method of storage or transfer is completely secure, so please use a unique password.
          </p>
        </section>

        <section>
          <h2>How long we keep information</h2>
          <p>
            Account details and synced favorites stay until you delete them or ask us to delete your
            account. Session records expire after 30 days or when you sign out. Browser-only
            favorites stay until you remove them or clear your browser data. Short-lived security
            counts are kept only in server memory.
          </p>
        </section>

        <section>
          <h2>Your choices and rights</h2>
          <p>
            You can view or change your favorites at any time, and sign out from the account menu.
            Depending on where you live, you may also have the right to ask for a copy of your
            account data, correct it, delete it, or object to certain processing. To make a request,
            use the{' '}
            <a href={CONTACT_URL} target="_blank" rel="noopener noreferrer">
              support page
            </a>
            . We may need to confirm that the account belongs to you before we act.
          </p>
          <p>
            If you are in the EEA or UK, you also have the right to contact your local data
            protection authority.
          </p>
        </section>

        <section>
          <h2>Children</h2>
          <p>
            OpenPlay is a general-audience sports guide and is not directed to children under 13. We
            do not knowingly collect personal information from children under 13. If you believe a
            child has created an account, contact us and we will delete it.
          </p>
        </section>

        <section>
          <h2>Changes to this policy</h2>
          <p>
            We may update this policy when the site or the law changes. We will post the new version
            on this page and change the date at the top.
          </p>
        </section>

        <div className="legal-back">
          <a href="/" className="btn btn-lime">
            <ArrowLeft size={16} aria-hidden="true" /> Back to OpenPlay
          </a>
        </div>
      </main>
    </div>
  );
}

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/barlow-condensed/latin-500.css';
import '@fontsource/barlow-condensed/latin-600.css';
import '@fontsource/barlow-condensed/latin-700.css';
import '@fontsource/barlow-condensed/latin-800.css';
import '@fontsource/inter/latin-400.css';
import '@fontsource/inter/latin-500.css';
import '@fontsource/inter/latin-600.css';
import '@fontsource/inter/latin-700.css';
import './styles.css';
import App from './App';
import { PrivacyPage } from './PrivacyPage';

const isPrivacyPage = window.location.pathname.replace(/\/+$/, '') === '/privacy';

createRoot(document.getElementById('root')!).render(
  <StrictMode>{isPrivacyPage ? <PrivacyPage /> : <App />}</StrictMode>,
);

// The installable app shell only runs in the production build.
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {
      // The site still works in the browser without the service worker.
    });
  });
}

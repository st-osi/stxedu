/* @refresh reload */
import { render } from 'solid-js/web';
import './index.css';
import { App } from './App';
import { initInstallPrompt } from './install';

initInstallPrompt();

render(() => <App />, document.getElementById('root')!);

// Register the offline service worker in production builds (generated into dist/sw.js).
if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {
      // Registration can fail (private mode, old browser) — the app still works online.
    });
  });
}

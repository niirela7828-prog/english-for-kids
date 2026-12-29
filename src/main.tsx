import React from 'react';
import ReactDOM from 'react-dom/client';
import '@fontsource/varela-round/400.css';
// Hebrew UI: a rounded font with real medium/bold weights (no blurry fake bold)
import '@fontsource/rubik/hebrew-400.css';
import '@fontsource/rubik/hebrew-500.css';
import '@fontsource/rubik/hebrew-700.css';
import '@fontsource/rubik/latin-400.css';
import '@fontsource/rubik/latin-500.css';
import '@fontsource/rubik/latin-700.css';
import './index.css';
import App from './App';
import { StoreProvider } from './lib/store';
import { registerSW } from 'virtual:pwa-register';
import { unlockSpeech } from './lib/speech';
import { unlockSound } from './lib/sounds';

// iPad/iPhone (and some Android browsers) only allow speech and sound after a tap: unlock on the first touch.
const unlock = () => {
  unlockSpeech();
  unlockSound();
  window.removeEventListener('pointerdown', unlock, true);
  window.removeEventListener('touchend', unlock, true);
};
window.addEventListener('pointerdown', unlock, true);
window.addEventListener('touchend', unlock, true); // older iOS: audio may only start on touchend

// Check for a new version on every launch, whenever the app comes back to the screen, and every 30 minutes.
// With autoUpdate the page reloads by itself once the new version is ready.
registerSW({
  immediate: true,
  onRegisteredSW(_url, reg) {
    if (!reg) return;
    const check = () => {
      if (navigator.onLine) reg.update().catch(() => {});
    };
    setInterval(check, 30 * 60 * 1000);
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') check();
    });
  },
});

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <StoreProvider>
      <App />
    </StoreProvider>
  </React.StrictMode>,
);

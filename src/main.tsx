import React from 'react';
import ReactDOM from 'react-dom/client';
import '@fontsource/varela-round/400.css';
import './index.css';
import App from './App';
import { StoreProvider } from './lib/store';
import { registerSW } from 'virtual:pwa-register';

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

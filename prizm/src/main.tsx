import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App.tsx';

// A deploy replaces the hashed /assets files, so a page loaded before it can ask for a chunk that no longer
// exists (the SPA fallback answers with index.html and the import fails). Reload once to pick up the new
// build. The timestamp guard stops a loop if the chunk is missing even after reloading; without
// sessionStorage there is no guard, so the error is left to surface instead.
const RELOAD_KEY = 'prizm_chunk_reload_at';
window.addEventListener('vite:preloadError', (event) => {
  try {
    const last = Number(sessionStorage.getItem(RELOAD_KEY) || 0);
    if (Date.now() - last < 10_000) return;
    sessionStorage.setItem(RELOAD_KEY, String(Date.now()));
  } catch {
    return;
  }
  event.preventDefault();
  window.location.reload();
});

const rootEl = document.getElementById('root');
if (rootEl) {
  createRoot(rootEl).render(
    <StrictMode>
      <App />
    </StrictMode>
  );
}

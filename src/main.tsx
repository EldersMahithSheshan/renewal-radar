import { createRoot } from 'react-dom/client';
import { App } from './ui/App';

const root = document.getElementById('root');
if (root) createRoot(root).render(<App />);

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  void navigator.serviceWorker.register(new URL(/* @vite-ignore */ './sw.js', document.baseURI), { updateViaCache: 'none' })
    .catch(() => window.dispatchEvent(new Event('offline-setup-failed')));
}

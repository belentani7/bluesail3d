import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './index.css';
import './visual-system.css';
import './visual-polish.css';

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  const registerServiceWorker = () => {
    void navigator.serviceWorker.register('/sw.js', { updateViaCache: 'none' })
      .catch((error: unknown) => console.warn('No se pudo registrar el service worker de Blue Sail.', error));
  };
  if (document.readyState === 'complete') registerServiceWorker();
  else window.addEventListener('load', registerServiceWorker, { once: true });
}

createRoot(document.getElementById('root')!).render(
  <React.StrictMode><App /></React.StrictMode>,
);

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/eb-garamond/index.css';
import '@fontsource-variable/eb-garamond/wght-italic.css';
import '@fontsource-variable/atkinson-hyperlegible-next/index.css';
import './index.css';
import './reader.css';
import './discover.css';
import './pages.css';
import './editions.css';
import './history.css';
import './appearance.css';
import './accounts.css';
import './languages.css';
import { AppearanceProvider } from './components/appearance';
import { initializeLanguage } from './lib/translations';
import { App } from './app';

initializeLanguage();

// Development inspectors (Agentation, element-source); the guarded import is dropped from production builds.
if (import.meta.env.DEV) void import('./lib/dev-tools');

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AppearanceProvider>
      <App />
    </AppearanceProvider>
  </StrictMode>,
);

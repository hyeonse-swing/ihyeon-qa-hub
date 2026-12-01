import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@hyeonse/design-system/tokens.css';
import '@hyeonse/design-system/components.css';
import './styles.css';
import { PreferencesProvider } from '@hyeonse/design-system/react';
import { App } from './App';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <PreferencesProvider>
      <App />
    </PreferencesProvider>
  </StrictMode>,
);

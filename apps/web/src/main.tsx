import '@fontsource/trirong/300.css';
import '@fontsource/trirong/400.css';
import '@fontsource/trirong/500.css';
import '@fontsource/anuphan/400.css';
import '@fontsource/anuphan/500.css';
import '@fontsource/anuphan/600.css';
import './styles/base.css';
import './styles/glass.css';
import './styles/components.css';
import './styles/pages.css';
import './styles/table.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router';
import { App } from './App.tsx';

// Notes from a short-lived feature. Nothing can show them any more, so they are not left behind
try { localStorage.removeItem('duangjai-takeaway'); } catch { /* storage is blocked */ }

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <App />
    </BrowserRouter>
  </StrictMode>,
);

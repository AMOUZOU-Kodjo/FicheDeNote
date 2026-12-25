import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import { enforceHttps } from './config/https.js';
import './styles/theme.css';

// Si la page est en HTTP sur un domaine public, on redirige avant de monter l'application.
if (!enforceHttps()) {
  createRoot(document.getElementById('root')).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
}

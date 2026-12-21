import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import SocialListeningApp from './listening/SocialListeningApp.jsx';
import ErrorBoundary from './components/ErrorBoundary.jsx';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <ErrorBoundary>
      <SocialListeningApp />
    </ErrorBoundary>
  </StrictMode>
);

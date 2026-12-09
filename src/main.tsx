import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { CentralErrorBoundary } from './components/CentralErrorBoundary.tsx';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <CentralErrorBoundary>
    <App />
  </CentralErrorBoundary>,
);

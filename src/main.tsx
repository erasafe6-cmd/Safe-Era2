import { lazy, Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import { CentralErrorBoundary } from './components/CentralErrorBoundary.tsx';
import './index.css';

const memberRouteMatch =
  typeof window !== 'undefined'
    ? window.location.pathname.match(/^\/member\/([a-zA-Z0-9_\-]+)\/?$/)
    : null;

if (memberRouteMatch && typeof document !== 'undefined') {
  document.documentElement.lang = 'ar';
  document.documentElement.dir = 'rtl';
}

const App = lazy(() => import('./App.tsx'));
const MemberVerificationPage = lazy(() =>
  import('./components/MemberVerificationPage.tsx').then((mod) => ({
    default: mod.MemberVerificationPage,
  })),
);

function handleStandaloneNavigate(path: string) {
  window.location.assign(path);
}

createRoot(document.getElementById('root')!).render(
  <CentralErrorBoundary>
    <Suspense fallback={null}>
      {memberRouteMatch ? (
        <MemberVerificationPage
          memberId={memberRouteMatch[1]}
          onNavigate={handleStandaloneNavigate}
        />
      ) : (
        <App />
      )}
    </Suspense>
  </CentralErrorBoundary>,
);

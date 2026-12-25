import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppShell } from '@/components/AppShell';

const DashboardPage = lazy(() => import('@/pages/DashboardPage'));
const StudioPage = lazy(() => import('@/pages/StudioPage'));
const LegislationPage = lazy(() => import('@/pages/LegislationPage'));
const ToolsPage = lazy(() => import('@/pages/ToolsPage'));
const ArchivePage = lazy(() => import('@/pages/ArchivePage'));

function PageLoader() {
  return (
    <div className="flex items-center justify-center py-20 text-sm text-[var(--text-muted)]">
      Se încarcă modulul…
    </div>
  );
}

export function App() {
  const base = import.meta.env.BASE_URL.replace(/\/$/, '') || '/';
  return (
    <BrowserRouter basename={base}>
      <AppShell>
        <Suspense fallback={<PageLoader />}>
          <Routes>
            <Route path="/" element={<DashboardPage />} />
            <Route path="/atelier" element={<StudioPage />} />
            <Route path="/legislatie" element={<LegislationPage />} />
            <Route path="/calculatoare" element={<ToolsPage />} />
            <Route path="/arhiva" element={<ArchivePage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </AppShell>
    </BrowserRouter>
  );
}

export default App;

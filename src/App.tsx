import { HashRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { ToastProvider } from '@/store/toast';
import { UiProvider, useUi } from '@/store/ui';
import { StudioProvider, useStudio } from '@/store/studio';
import { Sidebar } from '@/components/layout/Sidebar';
import { Topbar } from '@/components/layout/Topbar';
import { BottomNav } from '@/components/layout/BottomNav';
import { CommandPalette } from '@/components/layout/CommandPalette';
import { Toaster } from '@/components/layout/Toaster';
import { TaskDrawer } from '@/components/tasks/TaskDrawer';
import { TaskComposer } from '@/components/tasks/TaskComposer';
import { AuthGate } from '@/components/layout/AuthGate';
import { Button } from '@/components/ui';
import { cn } from '@/lib/utils';
import Dashboard from '@/pages/Dashboard';
import Work from '@/pages/Work';
import Review from '@/pages/Review';
import ReviewViewer from '@/pages/ReviewViewer';
import Deliverables from '@/pages/Deliverables';
import Clients from '@/pages/Clients';
import ClientDetail from '@/pages/ClientDetail';
import Packages from '@/pages/Packages';
import Time from '@/pages/Time';
import Settings from '@/pages/Settings';
import Portal from '@/pages/Portal';

function StudioShell() {
  const { sidebarCollapsed } = useUi();
  const { status, error, reload, viewer } = useStudio();
  const loc = useLocation();
  // Client logins never see the studio — send them to their own portal.
  if (viewer.kind === 'client') return <Navigate to={`/portal/${viewer.clientId}`} replace />;
  return (
    <div className="min-h-dvh">
      <Sidebar />
      <Topbar />
      <main
        className={cn(
          'pt-[calc(68px+env(safe-area-inset-top,0px))] pb-[calc(104px+env(safe-area-inset-bottom,0px))] transition-[padding] duration-200 md:pt-[76px] md:pb-10 md:pl-[92px]',
          !sidebarCollapsed && 'lg:pl-[264px]',
        )}
      >
        <div key={loc.pathname} className="animate-in mx-auto w-full max-w-[1480px] px-4 pt-2 sm:px-6">
          {status === 'error' ? (
            <div className="card p-6">
              <p className="eyebrow mb-2">Connection error</p>
              <p className="mb-4 text-[14px]">{error}</p>
              <Button onClick={reload}>Retry</Button>
            </div>
          ) : (
            <Routes>
              <Route path="/" element={<Dashboard />} />
              <Route path="/work" element={<Work />} />
              <Route path="/review" element={<Review />} />
              <Route path="/review/:assetId" element={<ReviewViewer />} />
              <Route path="/deliverables" element={<Deliverables />} />
              <Route path="/clients" element={<Clients />} />
              <Route path="/clients/:clientId" element={<ClientDetail />} />
              <Route path="/packages" element={<Packages />} />
              <Route path="/time" element={<Time />} />
              <Route path="/settings" element={<Settings />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          )}
        </div>
      </main>
      <BottomNav />
      <TaskDrawer />
      <TaskComposer />
      <CommandPalette />
    </div>
  );
}

export default function App() {
  return (
    <HashRouter>
      <ToastProvider>
        <UiProvider>
          <AuthGate>
            <StudioProvider>
              <Routes>
                {/* Client portal renders without studio chrome */}
                <Route path="/portal/:clientId" element={<Portal />} />
                <Route path="/*" element={<StudioShell />} />
              </Routes>
            </StudioProvider>
          </AuthGate>
          <Toaster />
        </UiProvider>
      </ToastProvider>
    </HashRouter>
  );
}

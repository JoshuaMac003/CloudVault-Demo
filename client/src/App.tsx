import { useEffect, lazy, Suspense } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuthStore } from '@/store/authStore';
import { useUIStore } from '@/store/uiStore';
import { isDemoMode } from '@/lib/demoMode';
import { setSessionUserId } from '@/mock/mockStore';
import { fetchCsrfToken } from '@/services/api';
import ProtectedRoute from '@/routes/ProtectedRoute';
import DashboardLayout from '@/layouts/DashboardLayout';
import { Skeleton } from '@/components/ui/skeleton';

const LandingPage = lazy(() => import('@/pages/LandingPage'));
const LoginPage = lazy(() => import('@/pages/auth/LoginPage'));
const RegisterPage = lazy(() => import('@/pages/auth/RegisterPage'));
const DashboardPage = lazy(() => import('@/pages/DashboardPage'));
const FilesPage = lazy(() => import('@/pages/FilesPage'));
const AdminPage = lazy(() => import('@/pages/AdminPage'));
const SharePage = lazy(() => import('@/pages/SharePage'));
const NotificationsPage = lazy(() => import('@/pages/NotificationsPage'));

const PageFallback = () => (
  <div className="flex min-h-[40vh] items-center justify-center p-8">
    <Skeleton className="h-32 w-full max-w-lg" />
  </div>
);

function App() {
  const { isAuthenticated, user } = useAuthStore();
  const { theme, setTheme } = useUIStore();

  useEffect(() => {
    setTheme(theme);
    if (!isDemoMode) fetchCsrfToken().catch(() => {});
    if (isDemoMode && user?._id) setSessionUserId(user._id);
  }, [user?._id]);

  return (
    <>
      {isDemoMode && (
        <div className="fixed bottom-4 left-1/2 z-50 -translate-x-1/2 rounded-full border border-primary/30 bg-card/90 px-4 py-1.5 text-xs text-muted-foreground backdrop-blur-md shadow-lg">
          Demo mode — all data is simulated locally
        </div>
      )}
      <Suspense fallback={<PageFallback />}>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={isAuthenticated ? <Navigate to="/dashboard" /> : <LoginPage />} />
          <Route path="/register" element={isAuthenticated ? <Navigate to="/dashboard" /> : <RegisterPage />} />
          <Route path="/share/:token" element={<SharePage />} />

          <Route
            element={
              <ProtectedRoute>
                <DashboardLayout />
              </ProtectedRoute>
            }
          >
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/files" element={<FilesPage />} />
            <Route path="/trash" element={<FilesPage />} />
            <Route path="/shared" element={<FilesPage />} />
            <Route path="/notifications" element={<NotificationsPage />} />
            <Route path="/settings" element={<div className="text-muted-foreground p-4 max-w-lg">Settings are simulated in demo mode. Theme toggle is available in the header.</div>} />
            <Route
              path="/admin"
              element={
                <ProtectedRoute adminOnly>
                  <AdminPage />
                </ProtectedRoute>
              }
            />
          </Route>

          <Route path="*" element={<Navigate to="/" />} />
        </Routes>
      </Suspense>
    </>
  );
}

export default App;

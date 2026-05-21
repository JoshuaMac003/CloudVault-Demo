import { Navigate, useLocation } from 'react-router-dom';
import { useAuthStore } from '@/store/authStore';
import { useQuery } from '@tanstack/react-query';
import { authService } from '@/services/authService';
import { isDemoMode } from '@/lib/demoMode';
import { setSessionUserId } from '@/mock/mockStore';
import { useEffect } from 'react';
import { Skeleton } from '@/components/ui/skeleton';

export default function ProtectedRoute({ children, adminOnly = false }: { children: React.ReactNode; adminOnly?: boolean }) {
  const location = useLocation();
  const { isAuthenticated, setUser, user } = useAuthStore();

  useEffect(() => {
    if (isDemoMode && user?._id) setSessionUserId(user._id);
  }, [user?._id]);

  const { isLoading } = useQuery({
    queryKey: ['me'],
    queryFn: async () => {
      const { data } = await authService.getMe();
      setUser(data.data.user);
      return data.data.user;
    },
    enabled: isAuthenticated && (!isDemoMode || !user),
    retry: false,
  });

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center gap-4 p-8">
        <Skeleton className="h-12 w-12 rounded-full" />
        <div className="space-y-2">
          <Skeleton className="h-4 w-48" />
          <Skeleton className="h-4 w-32" />
        </div>
      </div>
    );
  }

  if (adminOnly && user?.role !== 'admin') {
    return <Navigate to="/dashboard" replace />;
  }

  return <>{children}</>;
}

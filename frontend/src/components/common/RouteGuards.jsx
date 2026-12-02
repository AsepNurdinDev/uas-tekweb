import { useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { toast } from 'sonner';
import { authApi, QUERY_KEYS, queryClient, registerUnauthorizedHandler } from '@/utils/api';
import { useAuth } from '@/utils/auth';

export function SessionSynchronizer() {
  const { token, setUser, clearAuth } = useAuth();

  const meQuery = useQuery({
    queryKey: QUERY_KEYS.me,
    queryFn: () => authApi.getMe(),
    enabled: Boolean(token),
    staleTime: 5 * 60 * 1000,
    retry: false,
  });

  useEffect(() => {
    if (meQuery.data?.user) {
      setUser(meQuery.data.user);
    }
  }, [meQuery.data, setUser]);

  useEffect(() => {
    registerUnauthorizedHandler(() => {
      clearAuth();
      queryClient.clear();
      toast.error('Sesi Anda telah berakhir. Silakan login kembali.');
      if (window.location.pathname !== '/login') {
        window.location.assign('/login');
      }
    });
  }, [clearAuth]);

  return null;
}

export function GuestRoute({ children }) {
  const { isAuthenticated, user } = useAuth();
  const location = useLocation();

  if (isAuthenticated && user) {
    const from = location.state?.from;
    if (from && from !== '/login' && from !== '/register') {
      return <Navigate to={from} replace />;
    }
    return <Navigate to={user.role === 'admin' ? '/admin' : '/'} replace />;
  }

  return children ? <>{children}</> : <Outlet />;
}

export function ProtectedRoute({ children }) {
  const { isAuthenticated, token } = useAuth();
  const location = useLocation();

  if (!isAuthenticated || !token) {
    const from = `${location.pathname}${location.search}`;
    return <Navigate to="/login" state={{ from }} replace />;
  }

  return children ? <>{children}</> : <Outlet />;
}

export function AdminRoute({ children }) {
  const { isAuthenticated, token, user } = useAuth();
  const location = useLocation();

  if (!isAuthenticated || !token) {
    const from = `${location.pathname}${location.search}`;
    return <Navigate to="/login" state={{ from }} replace />;
  }

  if (user?.role !== 'admin') {
    return <Navigate to="/" replace />;
  }

  return children ? <>{children}</> : <Outlet />;
}

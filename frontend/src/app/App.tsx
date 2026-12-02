import { useEffect } from 'react';
import { RouterProvider } from 'react-router-dom';
import { Toaster, toast } from 'sonner';
import { QueryProvider } from '@/app/providers/QueryProvider';
import { queryClient } from '@/lib/queryClient';
import { router } from '@/app/router';
import { ErrorBoundary } from '@/components/feedback/ErrorBoundary';
import { useCurrentUser } from '@/features/auth/hooks/useAuth';
import { registerUnauthorizedHandler } from '@/lib/axios';

function SessionSynchronizer() {
  useCurrentUser();

  useEffect(() => {
    registerUnauthorizedHandler(() => {
      queryClient.clear();
      toast.error('Sesi Anda telah berakhir. Silakan login kembali.');
      if (window.location.pathname !== '/login') {
        window.location.assign('/login');
      }
    });
  }, []);

  return null;
}

export function App() {
  return (
    <ErrorBoundary>
      <QueryProvider>
        <SessionSynchronizer />
        <RouterProvider router={router} />
        <Toaster position="top-right" richColors closeButton />
      </QueryProvider>
    </ErrorBoundary>
  );
}

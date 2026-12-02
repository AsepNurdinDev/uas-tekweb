import { QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter } from 'react-router-dom';
import { Toaster } from 'sonner';
import { AppRoutes } from '@/components/common/AppRoutes';
import { AuthProvider, UiProvider } from '@/components/common/AuthContext';
import { ErrorBoundary } from '@/components/common/Feedback';
import { SessionSynchronizer } from '@/components/common/RouteGuards';
import { queryClient } from '@/utils/api';
import './App.css';

export function App() {
  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <UiProvider>
            <SessionSynchronizer />
            <BrowserRouter>
              <AppRoutes />
            </BrowserRouter>
            <Toaster position="top-right" richColors closeButton />
          </UiProvider>
        </AuthProvider>
      </QueryClientProvider>
    </ErrorBoundary>
  );
}

export default App;

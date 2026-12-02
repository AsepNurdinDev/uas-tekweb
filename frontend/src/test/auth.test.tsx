import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PublicLayout } from '@/app/layouts/PublicLayout';
import { AdminRoute, GuestRoute, ProtectedRoute } from '@/features/auth/components/RouteGuards';
import LoginPage from '@/features/auth/pages/LoginPage';
import RegisterPage from '@/features/auth/pages/RegisterPage';
import { authService } from '@/features/auth/services/authService';
import { useAuthStore } from '@/stores/authStore';
import { renderWithProviders } from '@/test/testUtils';

describe('Authentication, Authorization & Role-based Navigation', () => {
  beforeEach(() => {
    useAuthStore.getState().clearAuth();
    vi.restoreAllMocks();
  });

  it('validates login form fields before calling API', async () => {
    const user = userEvent.setup();
    const loginSpy = vi.spyOn(authService, 'login');

    renderWithProviders(<LoginPage />, { initialEntries: ['/login'] });

    await user.click(screen.getByRole('button', { name: /masuk/i }));

    expect(await screen.findByText(/email wajib diisi/i)).toBeInTheDocument();
    expect(await screen.findByText(/password wajib diisi/i)).toBeInTheDocument();
    expect(loginSpy).not.toHaveBeenCalled();

    await user.type(screen.getByLabelText(/email/i), 'invalid-email');
    await user.type(screen.getByLabelText(/password/i), 'secret123');
    await user.click(screen.getByRole('button', { name: /masuk/i }));

    expect(await screen.findByText(/format email tidak valid/i)).toBeInTheDocument();
    expect(loginSpy).not.toHaveBeenCalled();
  });

  it('validates registration form password length and confirmation mismatch', async () => {
    const user = userEvent.setup();
    const registerSpy = vi.spyOn(authService, 'register');

    renderWithProviders(<RegisterPage />, { initialEntries: ['/register'] });

    await user.type(screen.getByLabelText(/nama lengkap/i), 'Siti Rahma');
    await user.type(screen.getByLabelText(/^email/i), 'siti@komunitas.id');
    await user.type(screen.getByLabelText(/^password/i), 'short');
    await user.type(screen.getByLabelText(/konfirmasi password/i), 'different');
    await user.click(screen.getByRole('button', { name: /daftar akun/i }));

    expect(await screen.findByText(/password minimal 8 karakter/i)).toBeInTheDocument();
    expect(await screen.findByText(/konfirmasi password tidak cocok/i)).toBeInTheDocument();
    expect(registerSpy).not.toHaveBeenCalled();
  });

  it('updates and clears centralized authStore state', () => {
    const store = useAuthStore.getState();
    expect(store.isAuthenticated).toBe(false);
    expect(store.token).toBeNull();

    store.setAuth('sanctum-token-123', {
      id: 7,
      name: 'Budi Santoso',
      email: 'budi@komunitas.id',
      role: 'user',
    });

    expect(useAuthStore.getState().isAuthenticated).toBe(true);
    expect(useAuthStore.getState().token).toBe('sanctum-token-123');
    expect(useAuthStore.getState().user?.role).toBe('user');

    useAuthStore.getState().clearAuth();
    expect(useAuthStore.getState().isAuthenticated).toBe(false);
    expect(useAuthStore.getState().user).toBeNull();
  });

  it('redirects unauthenticated visitors on ProtectedRoute and non-admins on AdminRoute', () => {
    renderWithProviders(
      <Routes>
        <Route path="/login" element={<div>Login Screen</div>} />
        <Route element={<ProtectedRoute />}>
          <Route path="/dashboard" element={<div>User Dashboard Screen</div>} />
        </Route>
      </Routes>,
      { initialEntries: ['/dashboard'] },
    );

    expect(screen.getByText('Login Screen')).toBeInTheDocument();

    useAuthStore.getState().setAuth('user-token', {
      id: 2,
      name: 'Member User',
      email: 'member@test.id',
      role: 'user',
    });

    renderWithProviders(
      <Routes>
        <Route path="/dashboard" element={<div>Member Dashboard Fallback</div>} />
        <Route element={<AdminRoute />}>
          <Route path="/admin" element={<div>Admin Console Screen</div>} />
        </Route>
      </Routes>,
      { initialEntries: ['/admin'] },
    );

    expect(screen.getByText('Member Dashboard Fallback')).toBeInTheDocument();
  });

  it('redirects authenticated admin from GuestRoute to /admin and renders role-based nav', async () => {
    useAuthStore.getState().setAuth('admin-token', {
      id: 1,
      name: 'Admin Utama',
      email: 'admin@test.id',
      role: 'admin',
    });

    renderWithProviders(
      <Routes>
        <Route element={<GuestRoute />}>
          <Route path="/login" element={<div>Guest Login</div>} />
        </Route>
        <Route path="/admin" element={<div>Admin Home</div>} />
      </Routes>,
      { initialEntries: ['/login'] },
    );

    await waitFor(() => {
      expect(screen.getByText('Admin Home')).toBeInTheDocument();
    });

    renderWithProviders(
      <Routes>
        <Route element={<PublicLayout />}>
          <Route path="/" element={<div>Public Home</div>} />
        </Route>
      </Routes>,
      { initialEntries: ['/'] },
    );

    expect(screen.getByRole('link', { name: /admin panel/i })).toHaveAttribute('href', '/admin');
  });
});

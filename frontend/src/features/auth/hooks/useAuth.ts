import { useEffect } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { ApiError } from '@/lib/axios';
import { QUERY_KEYS } from '@/lib/constants';
import { useAuthStore } from '@/stores/authStore';
import {
  authService,
  type LoginPayload,
  type RegisterPayload,
  type UpdateProfilePayload,
} from '@/features/auth/services/authService';

export function useCurrentUser() {
  const token = useAuthStore((s) => s.token);
  const setUser = useAuthStore((s) => s.setUser);

  const query = useQuery({
    queryKey: QUERY_KEYS.me,
    queryFn: () => authService.getMe(),
    enabled: Boolean(token),
    staleTime: 5 * 60 * 1000,
    retry: false,
  });

  useEffect(() => {
    if (query.data?.user) {
      setUser(query.data.user);
    }
  }, [query.data, setUser]);

  return query;
}

export function useLogin() {
  const setAuth = useAuthStore((s) => s.setAuth);
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: LoginPayload) => authService.login(payload),
    onSuccess: (data) => {
      setAuth(data.token, data.user);
      queryClient.setQueryData(QUERY_KEYS.me, { user: data.user });
      toast.success(data.message || 'Login berhasil.');
    },
    onError: (err) => {
      const apiErr = err instanceof ApiError ? err : null;
      toast.error(apiErr?.message || 'Login gagal. Periksa kembali kredensial Anda.');
    },
  });
}

export function useRegister() {
  const setAuth = useAuthStore((s) => s.setAuth);
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: RegisterPayload) => authService.register(payload),
    onSuccess: (data) => {
      setAuth(data.token, data.user);
      queryClient.setQueryData(QUERY_KEYS.me, { user: data.user });
      toast.success(data.message || 'Registrasi berhasil.');
    },
    onError: (err) => {
      const apiErr = err instanceof ApiError ? err : null;
      toast.error(apiErr?.message || 'Registrasi gagal.');
    },
  });
}

export function useLogout() {
  const clearAuth = useAuthStore((s) => s.clearAuth);
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async () => {
      try {
        return await authService.logout();
      } catch {
        return { message: 'Logout berhasil.' };
      }
    },
    onSettled: () => {
      clearAuth();
      queryClient.clear();
      toast.success('Anda telah keluar dari akun.');
    },
  });
}

export function useUpdateProfile() {
  const setUser = useAuthStore((s) => s.setUser);
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: UpdateProfilePayload) => authService.updateProfile(payload),
    onSuccess: (data) => {
      setUser(data.user);
      queryClient.setQueryData(QUERY_KEYS.me, { user: data.user });
      toast.success(data.message || 'Profil berhasil diperbarui.');
    },
    onError: (err) => {
      const apiErr = err instanceof ApiError ? err : null;
      toast.error(apiErr?.message || 'Gagal memperbarui profil.');
    },
  });
}

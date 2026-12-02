import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { ApiError } from '@/lib/axios';
import { QUERY_KEYS } from '@/lib/constants';
import type { UserRole } from '@/types/api';
import { adminService, type AdminUserQueryParams } from '@/features/admin/services/adminService';

export function useAdminDashboard() {
  return useQuery({
    queryKey: QUERY_KEYS.adminDashboard,
    queryFn: () => adminService.getDashboard(),
    staleTime: 60 * 1000,
  });
}

export function useAdminUsers(params: AdminUserQueryParams = {}) {
  return useQuery({
    queryKey: QUERY_KEYS.adminUsers(params as Record<string, unknown>),
    queryFn: () => adminService.getUsers(params),
    placeholderData: (prev) => prev,
  });
}

export function useUpdateUserRole() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ userId, role }: { userId: number; role: UserRole }) =>
      adminService.updateUserRole(userId, role),
    onSuccess: (res) => {
      toast.success(res.message || 'Role pengguna diperbarui.');
      queryClient.invalidateQueries({ queryKey: ['admin', 'users'] });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.adminDashboard });
    },
    onError: (err) => {
      toast.error(err instanceof ApiError ? err.message : 'Gagal memperbarui role pengguna.');
    },
  });
}

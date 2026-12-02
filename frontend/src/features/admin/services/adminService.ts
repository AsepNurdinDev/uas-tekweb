import { apiClient } from '@/lib/axios';
import { normalizePaginatedResponse } from '@/lib/utils';
import type {
  AdminDashboardStats,
  LaravelResourcePaginated,
  PaginatedResponse,
  User,
  UserRole,
} from '@/types/api';

export interface AdminUserQueryParams {
  search?: string;
  role?: UserRole | '';
  page?: number;
}

export const adminService = {
  async getDashboard(): Promise<AdminDashboardStats> {
    const { data } = await apiClient.get<{ data: AdminDashboardStats }>('/admin/dashboard');
    return data.data;
  },

  async getUsers(params: AdminUserQueryParams = {}): Promise<PaginatedResponse<User>> {
    const cleanParams = Object.fromEntries(
      Object.entries(params).filter(([, v]) => v !== '' && v !== undefined && v !== null),
    );
    const { data } = await apiClient.get<LaravelResourcePaginated<User>>('/admin/users', {
      params: cleanParams,
    });
    return normalizePaginatedResponse(data);
  },

  async updateUserRole(userId: number, role: UserRole): Promise<{ message: string; user: User }> {
    const { data } = await apiClient.patch<{ message: string; user: User }>(
      `/admin/users/${userId}/role`,
      { role },
    );
    return data;
  },
};

import { apiClient } from '@/lib/axios';
import type { Category } from '@/types/api';

export interface CategoryPayload {
  name: string;
  description?: string | null;
  is_active?: boolean;
}

export const categoryService = {
  async getPublicCategories(): Promise<Category[]> {
    const { data } = await apiClient.get<{ data: Category[] }>('/categories');
    return data.data;
  },

  async getAdminCategories(): Promise<Category[]> {
    const { data } = await apiClient.get<{ data: Category[] }>('/admin/categories');
    return data.data;
  },

  async createCategory(payload: CategoryPayload): Promise<{ message: string; data: Category }> {
    const { data } = await apiClient.post<{ message: string; data: Category }>(
      '/admin/categories',
      payload,
    );
    return data;
  },

  async updateCategory(
    id: number,
    payload: CategoryPayload,
  ): Promise<{ message: string; data: Category }> {
    const { data } = await apiClient.put<{ message: string; data: Category }>(
      `/admin/categories/${id}`,
      payload,
    );
    return data;
  },

  async deleteCategory(id: number): Promise<{ message: string }> {
    const { data } = await apiClient.delete<{ message: string }>(`/admin/categories/${id}`);
    return data;
  },
};

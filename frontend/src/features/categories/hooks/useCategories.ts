import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { ApiError } from '@/lib/axios';
import { QUERY_KEYS } from '@/lib/constants';
import {
  categoryService,
  type CategoryPayload,
} from '@/features/categories/services/categoryService';

export function usePublicCategories() {
  return useQuery({
    queryKey: QUERY_KEYS.categories,
    queryFn: () => categoryService.getPublicCategories(),
    staleTime: 10 * 60 * 1000,
  });
}

export function useAdminCategories() {
  return useQuery({
    queryKey: QUERY_KEYS.adminCategories,
    queryFn: () => categoryService.getAdminCategories(),
    staleTime: 2 * 60 * 1000,
  });
}

export function useCreateCategory() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: CategoryPayload) => categoryService.createCategory(payload),
    onSuccess: (res) => {
      toast.success(res.message || 'Kategori berhasil ditambahkan.');
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.adminCategories });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.categories });
    },
    onError: (err) => {
      toast.error(err instanceof ApiError ? err.message : 'Gagal membuat kategori.');
    },
  });
}

export function useUpdateCategory() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: CategoryPayload }) =>
      categoryService.updateCategory(id, payload),
    onSuccess: (res) => {
      toast.success(res.message || 'Kategori berhasil diperbarui.');
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.adminCategories });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.categories });
    },
    onError: (err) => {
      toast.error(err instanceof ApiError ? err.message : 'Gagal memperbarui kategori.');
    },
  });
}

export function useDeleteCategory() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => categoryService.deleteCategory(id),
    onSuccess: (res) => {
      toast.success(res.message || 'Kategori berhasil dihapus.');
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.adminCategories });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.categories });
    },
    onError: (err) => {
      toast.error(err instanceof ApiError ? err.message : 'Gagal menghapus kategori.');
    },
  });
}

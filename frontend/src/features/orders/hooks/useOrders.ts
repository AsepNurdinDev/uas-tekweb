import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { ApiError } from '@/lib/axios';
import { QUERY_KEYS } from '@/lib/constants';
import {
  orderService,
  type AdminOrderQueryParams,
  type CreateOrderItemInput,
} from '@/features/orders/services/orderService';

export function useMyOrders(page = 1) {
  return useQuery({
    queryKey: QUERY_KEYS.myOrders(page),
    queryFn: () => orderService.getMyOrders(page),
    placeholderData: (prev) => prev,
  });
}

export function useMyOrderDetail(orderId: number | string) {
  return useQuery({
    queryKey: QUERY_KEYS.myOrderDetail(orderId),
    queryFn: () => orderService.getMyOrderById(orderId),
    enabled: Boolean(orderId),
  });
}

export function useCreateOrder() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ eventId, items }: { eventId: number; items: CreateOrderItemInput[] }) =>
      orderService.createOrder(eventId, items),
    onSuccess: (res) => {
      toast.success(res.message || 'Pesanan berhasil dibuat.');
      queryClient.invalidateQueries({ queryKey: ['orders', 'my'] });
      queryClient.invalidateQueries({ queryKey: ['events', 'public'] });
    },
    onError: (err) => {
      toast.error(err instanceof ApiError ? err.message : 'Gagal membuat pesanan tiket.');
    },
  });
}

export function useUploadPaymentProof() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      orderId,
      file,
      paymentNote,
      onUploadProgress,
    }: {
      orderId: number;
      file: File;
      paymentNote?: string;
      onUploadProgress?: (percent: number) => void;
    }) => orderService.uploadPaymentProof(orderId, file, paymentNote, onUploadProgress),
    onSuccess: (res, vars) => {
      toast.success(res.message || 'Bukti pembayaran berhasil dikirim.');
      queryClient.invalidateQueries({ queryKey: ['orders', 'my'] });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.myOrderDetail(vars.orderId) });
    },
    onError: (err) => {
      toast.error(err instanceof ApiError ? err.message : 'Gagal mengunggah bukti pembayaran.');
    },
  });
}

export function useCancelMyOrder() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (orderId: number) => orderService.cancelMyOrder(orderId),
    onSuccess: (res, orderId) => {
      toast.success(res.message || 'Pesanan berhasil dibatalkan.');
      queryClient.invalidateQueries({ queryKey: ['orders', 'my'] });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.myOrderDetail(orderId) });
      queryClient.invalidateQueries({ queryKey: ['events', 'public'] });
    },
    onError: (err) => {
      toast.error(err instanceof ApiError ? err.message : 'Gagal membatalkan pesanan.');
    },
  });
}

export function useAdminOrders(params: AdminOrderQueryParams = {}) {
  return useQuery({
    queryKey: QUERY_KEYS.adminOrders(params as Record<string, unknown>),
    queryFn: () => orderService.getAdminOrders(params),
    placeholderData: (prev) => prev,
  });
}

export function useAdminOrderDetail(orderId: number | string) {
  return useQuery({
    queryKey: QUERY_KEYS.adminOrderDetail(orderId),
    queryFn: () => orderService.getAdminOrderById(orderId),
    enabled: Boolean(orderId),
  });
}

export function useVerifyPayment() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (orderId: number) => orderService.verifyPayment(orderId),
    onSuccess: (res, orderId) => {
      toast.success(res.message || 'Pembayaran diverifikasi dan tiket diterbitkan.');
      queryClient.invalidateQueries({ queryKey: ['admin', 'orders'] });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.adminOrderDetail(orderId) });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.adminDashboard });
    },
    onError: (err) => {
      toast.error(err instanceof ApiError ? err.message : 'Gagal memverifikasi pembayaran.');
    },
  });
}

export function useRejectPayment() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ orderId, reason }: { orderId: number; reason: string }) =>
      orderService.rejectPayment(orderId, reason),
    onSuccess: (res, vars) => {
      toast.success(res.message || 'Pembayaran ditolak dan kuota dikembalikan.');
      queryClient.invalidateQueries({ queryKey: ['admin', 'orders'] });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.adminOrderDetail(vars.orderId) });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.adminDashboard });
    },
    onError: (err) => {
      toast.error(err instanceof ApiError ? err.message : 'Gagal menolak pembayaran.');
    },
  });
}

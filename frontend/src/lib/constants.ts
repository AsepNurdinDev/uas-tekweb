import type { EventStatus, OrderStatus } from '@/types/api';

export const APP_NAME = 'Community Event';
export const APP_TAGLINE = 'Sistem Informasi Event Berbasis Komunitas';

export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000/api/v1';

export const STORAGE_BASE_URL = API_BASE_URL.replace(/\/api\/v1\/?$/, '');

export const MAX_UPLOAD_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB (matches backend max:5120)
export const ACCEPTED_IMAGE_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];

export const EVENT_STATUS_META: Record<
  EventStatus,
  { label: string; variant: 'warning' | 'success' | 'danger' | 'neutral' | 'info' }
> = {
  pending: { label: 'Menunggu Persetujuan', variant: 'warning' },
  approved: { label: 'Disetujui / Terbit', variant: 'success' },
  rejected: { label: 'Ditolak', variant: 'danger' },
  cancelled: { label: 'Dibatalkan', variant: 'neutral' },
  completed: { label: 'Selesai', variant: 'info' },
};

export const ORDER_STATUS_META: Record<
  OrderStatus,
  { label: string; variant: 'warning' | 'success' | 'danger' | 'neutral' | 'info' }
> = {
  pending_payment: { label: 'Menunggu Pembayaran', variant: 'warning' },
  pending_verification: { label: 'Menunggu Verifikasi', variant: 'info' },
  paid: { label: 'Lunas / Terverifikasi', variant: 'success' },
  rejected: { label: 'Pembayaran Ditolak', variant: 'danger' },
  cancelled: { label: 'Dibatalkan', variant: 'neutral' },
  expired: { label: 'Kedaluwarsa', variant: 'neutral' },
  refunded: { label: 'Dana Dikembalikan', variant: 'neutral' },
};

export const QUERY_KEYS = {
  me: ['auth', 'me'] as const,
  categories: ['categories', 'public'] as const,
  adminCategories: ['categories', 'admin'] as const,
  publicEvents: (params?: Record<string, unknown>) => ['events', 'public', params] as const,
  publicEventDetail: (slug: string) => ['events', 'public', 'detail', slug] as const,
  myEvents: (page?: number) => ['events', 'my', page] as const,
  myEventDetail: (id: number | string) => ['events', 'my', 'detail', String(id)] as const,
  myOrders: (page?: number) => ['orders', 'my', page] as const,
  myOrderDetail: (id: number | string) => ['orders', 'my', 'detail', String(id)] as const,
  myTickets: (page?: number) => ['tickets', 'my', page] as const,
  adminDashboard: ['admin', 'dashboard'] as const,
  adminSubmissions: (page?: number) => ['admin', 'submissions', page] as const,
  adminEvents: (params?: Record<string, unknown>) => ['admin', 'events', params] as const,
  adminEventDetail: (id: number | string) => ['admin', 'events', 'detail', String(id)] as const,
  adminUsers: (params?: Record<string, unknown>) => ['admin', 'users', params] as const,
  adminOrders: (params?: Record<string, unknown>) => ['admin', 'orders', params] as const,
  adminOrderDetail: (id: number | string) => ['admin', 'orders', 'detail', String(id)] as const,
};

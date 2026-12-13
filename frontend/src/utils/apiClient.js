import axios from 'axios';
import { QueryClient } from '@tanstack/react-query';
import { clearStoredAuth, getAuthToken } from '@/utils/auth';

export const APP_NAME = 'Community Event';
export const APP_TAGLINE = 'Sistem Informasi Event Berbasis Komunitas';

export const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL ||
  (import.meta.env.DEV ? 'http://127.0.0.1:8000/api/v1' : '/api/v1');

export const STORAGE_BASE_URL = API_BASE_URL.replace(/\/api\/v1\/?$/, '');

export const MAX_UPLOAD_SIZE_BYTES = 5 * 1024 * 1024;
export const ACCEPTED_IMAGE_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];

export const EVENT_STATUS_META = {
  pending: { label: 'Menunggu Persetujuan', variant: 'warning' },
  approved: { label: 'Disetujui / Terbit', variant: 'success' },
  rejected: { label: 'Ditolak', variant: 'danger' },
  cancelled: { label: 'Dibatalkan', variant: 'neutral' },
  completed: { label: 'Selesai', variant: 'info' },
};

export const ORDER_STATUS_META = {
  pending_payment: { label: 'Menunggu Pembayaran', variant: 'warning' },
  paid: { label: 'Lunas', variant: 'success' },
  cancelled: { label: 'Dibatalkan', variant: 'neutral' },
  expired: { label: 'Kedaluwarsa', variant: 'neutral' },
  refunded: { label: 'Dana Dikembalikan', variant: 'neutral' },
};

const PAYMENT_TYPE_LABELS = {
  free: 'Tiket Gratis',
  qris: 'QRIS',
  gopay: 'GoPay',
  shopeepay: 'ShopeePay',
  bank_transfer: 'Virtual Account / Transfer',
  echannel: 'Mandiri Bill',
  permata: 'Permata VA',
  credit_card: 'Kartu Kredit',
  cstore: 'Gerai Retail',
  akulaku: 'Akulaku',
  kredivo: 'Kredivo',
};

export function formatPaymentMethod(order) {
  if (!order) return '-';
  if (order.payment_type) {
    return (
      PAYMENT_TYPE_LABELS[order.payment_type] ||
      order.payment_type
        .split('_')
        .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
        .join(' ')
    );
  }
  if (order.total_amount === 0) return 'Tiket Gratis';
  if (order.payment_gateway === 'midtrans') return 'Midtrans';
  return '-';
}

export const QUERY_KEYS = {
  me: ['auth', 'me'],
  categories: ['categories', 'public'],
  adminCategories: ['categories', 'admin'],
  publicEvents: (params) => ['events', 'public', params],
  publicEventDetail: (slug) => ['events', 'public', 'detail', slug],
  myEvents: (page) => ['events', 'my', page],
  myEventDetail: (id) => ['events', 'my', 'detail', String(id)],
  myOrders: (page) => ['orders', 'my', page],
  myOrderDetail: (id) => ['orders', 'my', 'detail', String(id)],
  myTickets: (page) => ['tickets', 'my', page],
  adminDashboard: ['admin', 'dashboard'],
  adminSubmissions: (page) => ['admin', 'submissions', page],
  adminEvents: (params) => ['admin', 'events', params],
  adminEventDetail: (id) => ['admin', 'events', 'detail', String(id)],
  adminUsers: (params) => ['admin', 'users', params],
  adminOrders: (params) => ['admin', 'orders', params],
  adminOrderDetail: (id) => ['admin', 'orders', 'detail', String(id)],
};

export class ApiError extends Error {
  constructor(message, status, fieldErrors = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

export function parseApiError(error) {
  if (error instanceof ApiError) return error;

  if (axios.isAxiosError(error)) {
    if (axios.isCancel(error)) return new ApiError('Permintaan dibatalkan.', 0);

    const status = error.response?.status ?? 0;
    const data = error.response?.data;
    const fieldErrors = data?.errors ?? {};

    if (status === 0) {
      return new ApiError(
        'Tidak dapat terhubung ke server. Pastikan API backend aktif dan koneksi stabil.',
        0,
      );
    }
    if (status === 422) {
      const firstFieldMessage = Object.values(fieldErrors).flat()[0];
      return new ApiError(
        firstFieldMessage || data?.message || 'Data yang dimasukkan tidak valid.',
        422,
        fieldErrors,
      );
    }
    if (status === 401) {
      return new ApiError(
        data?.message || 'Sesi Anda telah berakhir. Silakan login kembali.',
        401,
      );
    }
    if (status === 403) {
      return new ApiError(
        data?.message || 'Anda tidak memiliki izin untuk mengakses fitur ini.',
        403,
      );
    }
    if (status === 404) {
      return new ApiError(data?.message || 'Data yang diminta tidak ditemukan.', 404);
    }
    if ((status === 502 || status === 503) && data?.message) {
      return new ApiError(data.message, status);
    }
    if (status >= 500) {
      return new ApiError('Terjadi gangguan pada server. Silakan coba beberapa saat lagi.', status);
    }
    return new ApiError(data?.message || 'Terjadi kesalahan saat memproses permintaan.', status);
  }

  if (error instanceof Error) return new ApiError(error.message, 0);
  return new ApiError('Terjadi kesalahan yang tidak terduga.', 0);
}

export function resolveStorageUrl(pathOrUrl) {
  if (!pathOrUrl) return null;
  if (/^https?:\/\//i.test(pathOrUrl)) return pathOrUrl;
  const cleaned = pathOrUrl.replace(/^\/+/, '');
  if (cleaned.startsWith('storage/')) return `${STORAGE_BASE_URL}/${cleaned}`;
  return `${STORAGE_BASE_URL}/storage/${cleaned}`;
}

export function normalizePaginatedResponse(raw) {
  const data = Array.isArray(raw?.data) ? raw.data : [];
  if (raw?.meta) return { data, meta: raw.meta };
  return {
    data,
    meta: {
      current_page: raw?.current_page ?? 1,
      last_page: raw?.last_page ?? 1,
      per_page: raw?.per_page ?? data.length,
      total: raw?.total ?? data.length,
      from: raw?.from ?? (data.length > 0 ? 1 : null),
      to: raw?.to ?? (data.length > 0 ? data.length : null),
    },
  };
}

export function cleanParams(params = {}) {
  return Object.fromEntries(
    Object.entries(params).filter(([, v]) => v !== '' && v !== undefined && v !== null),
  );
}

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: { Accept: 'application/json' },
  timeout: 30000,
});

apiClient.interceptors.request.use((config) => {
  const token = getAuthToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

let unauthorizedHandler = null;

export function registerUnauthorizedHandler(handler) {
  unauthorizedHandler = handler;
}

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const requestUrl = error.config?.url ?? '';

    if (status === 401 && !requestUrl.includes('/login') && !requestUrl.includes('/register')) {
      clearStoredAuth();
      if (unauthorizedHandler) unauthorizedHandler();
    }

    return Promise.reject(parseApiError(error));
  },
);

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 10 * 1000,
      gcTime: 10 * 60 * 1000,
      refetchOnWindowFocus: true,
      retry: (failureCount, error) => {
        if (error instanceof ApiError && [401, 403, 404, 422].includes(error.status)) {
          return false;
        }
        return failureCount < 1;
      },
    },
  },
});

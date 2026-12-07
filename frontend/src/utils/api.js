import axios from 'axios';
import { QueryClient } from '@tanstack/react-query';
import { clearStoredAuth, getAuthToken } from '@/utils/auth';
import { toApiDateTime } from '@/utils/formatDate';

export const APP_NAME = 'Community Event';
export const APP_TAGLINE = 'Sistem Informasi Event Berbasis Komunitas';

export const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000/api/v1';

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
  pending_verification: { label: 'Menunggu Verifikasi', variant: 'info' },
  paid: { label: 'Lunas / Terverifikasi', variant: 'success' },
  rejected: { label: 'Pembayaran Ditolak', variant: 'danger' },
  cancelled: { label: 'Dibatalkan', variant: 'neutral' },
  expired: { label: 'Kedaluwarsa', variant: 'neutral' },
  refunded: { label: 'Dana Dikembalikan', variant: 'neutral' },
};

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

function cleanParams(params = {}) {
  return Object.fromEntries(
    Object.entries(params).filter(([, v]) => v !== '' && v !== undefined && v !== null),
  );
}

function buildEventFormData(payload, methodOverride) {
  const formData = new FormData();
  if (methodOverride) formData.append('_method', methodOverride);
  formData.append('category_id', String(payload.category_id));
  formData.append('title', payload.title);
  formData.append('description', payload.description);
  formData.append('venue_name', payload.venue_name);
  formData.append('address', payload.address);
  formData.append('city', payload.city);
  formData.append('starts_at', toApiDateTime(payload.starts_at));
  formData.append('ends_at', toApiDateTime(payload.ends_at));
  formData.append('organizer_name', payload.organizer_name);
  if (payload.organizer_contact) formData.append('organizer_contact', payload.organizer_contact);
  if (payload.poster instanceof File) formData.append('poster', payload.poster);
  payload.ticket_types.forEach((tt, idx) => {
    formData.append(`ticket_types[${idx}][name]`, tt.name);
    if (tt.description) formData.append(`ticket_types[${idx}][description]`, tt.description);
    formData.append(`ticket_types[${idx}][price]`, String(tt.price));
    formData.append(`ticket_types[${idx}][quota]`, String(tt.quota));
    if (tt.sales_starts_at) {
      formData.append(`ticket_types[${idx}][sales_starts_at]`, toApiDateTime(tt.sales_starts_at));
    }
    if (tt.sales_ends_at) {
      formData.append(`ticket_types[${idx}][sales_ends_at]`, toApiDateTime(tt.sales_ends_at));
    }
  });
  return formData;
}

export const authApi = {
  async register(payload) {
    const { data } = await apiClient.post('/register', payload);
    return data;
  },
  async login(payload) {
    const { data } = await apiClient.post('/login', payload);
    return data;
  },
  async logout() {
    const { data } = await apiClient.post('/logout');
    return data;
  },
  async getMe() {
    const { data } = await apiClient.get('/me');
    return data;
  },
  async updateProfile(payload) {
    const { data } = await apiClient.put('/me', payload);
    return data;
  },
};

export const categoryApi = {
  async getPublicCategories() {
    const { data } = await apiClient.get('/categories');
    return data.data;
  },
  async getAdminCategories() {
    const { data } = await apiClient.get('/admin/categories');
    return data.data;
  },
  async createCategory(payload) {
    const { data } = await apiClient.post('/admin/categories', payload);
    return data;
  },
  async updateCategory(id, payload) {
    const { data } = await apiClient.put(`/admin/categories/${id}`, payload);
    return data;
  },
  async deleteCategory(id) {
    const { data } = await apiClient.delete(`/admin/categories/${id}`);
    return data;
  },
};

export const eventApi = {
  async getPublicEvents(params = {}, signal) {
    const { data } = await apiClient.get('/events', { params: cleanParams(params), signal });
    return normalizePaginatedResponse(data);
  },
  async getPublicEventBySlug(slug, signal) {
    const { data } = await apiClient.get(`/events/${slug}`, { signal });
    return data.data;
  },
  async getMyEvents(page = 1) {
    const { data } = await apiClient.get('/my/events', { params: { page } });
    return normalizePaginatedResponse(data);
  },
  async getMyEventById(id) {
    const { data } = await apiClient.get(`/my/events/${id}`);
    return data.data;
  },
  async createMyEvent(payload) {
    const formData = buildEventFormData(payload);
    const { data } = await apiClient.post('/my/events', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return data;
  },
  async updateMyEvent(id, payload) {
    if (payload.poster instanceof File) {
      const formData = buildEventFormData(payload, 'PUT');
      const { data } = await apiClient.post(`/my/events/${id}`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      return data;
    }
    const { data } = await apiClient.put(`/my/events/${id}`, {
      category_id: payload.category_id,
      title: payload.title,
      description: payload.description,
      venue_name: payload.venue_name,
      address: payload.address,
      city: payload.city,
      starts_at: toApiDateTime(payload.starts_at),
      ends_at: toApiDateTime(payload.ends_at),
      organizer_name: payload.organizer_name,
      organizer_contact: payload.organizer_contact || null,
      ticket_types: payload.ticket_types.map((t) => ({
        name: t.name,
        description: t.description || null,
        price: t.price,
        quota: t.quota,
        sales_starts_at: t.sales_starts_at ? toApiDateTime(t.sales_starts_at) : null,
        sales_ends_at: t.sales_ends_at ? toApiDateTime(t.sales_ends_at) : null,
      })),
    });
    return data;
  },
  async deleteMyEvent(id) {
    const { data } = await apiClient.delete(`/my/events/${id}`);
    return data;
  },
  async getAdminSubmissions(page = 1) {
    const { data } = await apiClient.get('/admin/event-submissions', { params: { page } });
    return normalizePaginatedResponse(data);
  },
  async getAdminEvents(params = {}) {
    const { data } = await apiClient.get('/admin/events', { params: cleanParams(params) });
    return normalizePaginatedResponse(data);
  },
  async getAdminEventById(id) {
    const { data } = await apiClient.get(`/admin/events/${id}`);
    return data.data;
  },
  async createAdminEvent(payload) {
    const formData = buildEventFormData(payload);
    const { data } = await apiClient.post('/admin/events', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return data;
  },
  async updateAdminEvent(id, payload) {
    if (payload.poster instanceof File) {
      const formData = new FormData();
      formData.append('_method', 'PUT');
      if (payload.category_id !== undefined) formData.append('category_id', String(payload.category_id));
      if (payload.title !== undefined) formData.append('title', payload.title);
      if (payload.description !== undefined) formData.append('description', payload.description);
      if (payload.venue_name !== undefined) formData.append('venue_name', payload.venue_name);
      if (payload.address !== undefined) formData.append('address', payload.address);
      if (payload.city !== undefined) formData.append('city', payload.city);
      if (payload.starts_at !== undefined) formData.append('starts_at', toApiDateTime(payload.starts_at));
      if (payload.ends_at !== undefined) formData.append('ends_at', toApiDateTime(payload.ends_at));
      if (payload.organizer_name !== undefined) formData.append('organizer_name', payload.organizer_name);
      if (payload.organizer_contact !== undefined && payload.organizer_contact !== null) {
        formData.append('organizer_contact', payload.organizer_contact);
      }
      if (payload.is_published !== undefined) {
        formData.append('is_published', payload.is_published ? '1' : '0');
      }
      if (payload.status !== undefined) formData.append('status', payload.status);
      formData.append('poster', payload.poster);

      const { data } = await apiClient.post(`/admin/events/${id}`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      return data;
    }

    const body = { ...payload };
    delete body.poster;
    if (payload.starts_at) body.starts_at = toApiDateTime(payload.starts_at);
    if (payload.ends_at) body.ends_at = toApiDateTime(payload.ends_at);

    const { data } = await apiClient.put(`/admin/events/${id}`, body);
    return data;
  },
  async deleteAdminEvent(id) {
    const { data } = await apiClient.delete(`/admin/events/${id}`);
    return data;
  },
  async approveEvent(id) {
    const { data } = await apiClient.post(`/admin/events/${id}/approve`);
    return data;
  },
  async rejectEvent(id, reason) {
    const { data } = await apiClient.post(`/admin/events/${id}/reject`, { reason });
    return data;
  },
  async addTicketType(eventId, payload) {
    const { data } = await apiClient.post(`/admin/events/${eventId}/ticket-types`, payload);
    return data;
  },
  async updateTicketType(ticketTypeId, payload) {
    const { data } = await apiClient.put(`/admin/ticket-types/${ticketTypeId}`, payload);
    return data;
  },
  async deleteTicketType(ticketTypeId) {
    const { data } = await apiClient.delete(`/admin/ticket-types/${ticketTypeId}`);
    return data;
  },
};

export const orderApi = {
  async createOrder(eventId, items) {
    const { data } = await apiClient.post(`/events/${eventId}/orders`, { items });
    return data;
  },
  async createPayment(orderId) {
    const { data } = await apiClient.post(`/my/orders/${orderId}/pay`);
    return data;
  },
  async getMyOrders(page = 1) {
    const { data } = await apiClient.get('/my/orders', { params: { page } });
    return normalizePaginatedResponse(data);
  },
  async getMyOrderById(orderId) {
    const { data } = await apiClient.get(`/my/orders/${orderId}`);
    return data.data;
  },
  async uploadPaymentProof(orderId, file, paymentNote, onUploadProgress) {
    const formData = new FormData();
    formData.append('payment_proof', file);
    if (paymentNote && paymentNote.trim()) {
      formData.append('payment_note', paymentNote.trim());
    }
    const { data } = await apiClient.post(`/my/orders/${orderId}/payment-proof`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      onUploadProgress: (progressEvent) => {
        if (onUploadProgress && progressEvent.total) {
          onUploadProgress(Math.round((progressEvent.loaded * 100) / progressEvent.total));
        }
      },
    });
    return data;
  },
  async cancelMyOrder(orderId) {
    const { data } = await apiClient.post(`/my/orders/${orderId}/cancel`);
    return data;
  },
  async getAdminOrders(params = {}) {
    const { data } = await apiClient.get('/admin/orders', { params: cleanParams(params) });
    return normalizePaginatedResponse(data);
  },
  async getAdminOrderById(orderId) {
    const { data } = await apiClient.get(`/admin/orders/${orderId}`);
    return data.data;
  },
  async verifyPayment(orderId) {
    const { data } = await apiClient.post(`/admin/orders/${orderId}/verify`);
    return data;
  },
  async rejectPayment(orderId, reason) {
    const { data } = await apiClient.post(`/admin/orders/${orderId}/reject-payment`, { reason });
    return data;
  },
};

export const ticketApi = {
  async getMyTickets(page = 1) {
    const { data } = await apiClient.get('/my/tickets', { params: { page } });
    return normalizePaginatedResponse(data);
  },
};

export const adminApi = {
  async getDashboard() {
    const { data } = await apiClient.get('/admin/dashboard');
    return data.data;
  },
  async getUsers(params = {}) {
    const { data } = await apiClient.get('/admin/users', { params: cleanParams(params) });
    return normalizePaginatedResponse(data);
  },
  async updateUserRole(userId, role) {
    const { data } = await apiClient.patch(`/admin/users/${userId}/role`, { role });
    return data;
  },
};

export const aiApi = {
  async chat({ message, history = [] }) {
    const { data } = await apiClient.post('/ai/chat', { message, history });
    return data.data;
  },
};

import axios, { AxiosError } from 'axios';
import { API_BASE_URL } from '@/lib/constants';
import { useAuthStore } from '@/stores/authStore';
import type { ApiErrorResponse } from '@/types/api';

export class ApiError extends Error {
  status: number;
  fieldErrors: Record<string, string[]>;

  constructor(message: string, status: number, fieldErrors: Record<string, string[]> = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

export function parseApiError(error: unknown): ApiError {
  if (error instanceof ApiError) {
    return error;
  }

  if (axios.isAxiosError<ApiErrorResponse>(error)) {
    const axiosErr = error as AxiosError<ApiErrorResponse>;
    if (axios.isCancel(axiosErr)) {
      return new ApiError('Permintaan dibatalkan.', 0);
    }

    const status = axiosErr.response?.status ?? 0;
    const data = axiosErr.response?.data;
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
      return new ApiError(data?.message || 'Sesi Anda telah berakhir. Silakan login kembali.', 401);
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

  if (error instanceof Error) {
    return new ApiError(error.message, 0);
  }

  return new ApiError('Terjadi kesalahan yang tidak terduga.', 0);
}

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    Accept: 'application/json',
  },
  timeout: 30000,
});

apiClient.interceptors.request.use((config) => {
  const token = useAuthStore.getState().token;
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

let unauthorizedHandler: (() => void) | null = null;

export function registerUnauthorizedHandler(handler: () => void) {
  unauthorizedHandler = handler;
}

apiClient.interceptors.response.use(
  (response) => response,
  (error: AxiosError<ApiErrorResponse>) => {
    const status = error.response?.status;
    const requestUrl = error.config?.url ?? '';

    if (status === 401 && !requestUrl.includes('/login') && !requestUrl.includes('/register')) {
      useAuthStore.getState().clearAuth();
      if (unauthorizedHandler) {
        unauthorizedHandler();
      }
    }

    return Promise.reject(parseApiError(error));
  },
);

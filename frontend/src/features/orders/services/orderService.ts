import { apiClient } from '@/lib/axios';
import { normalizePaginatedResponse } from '@/lib/utils';
import type { LaravelResourcePaginated, Order, OrderStatus, PaginatedResponse } from '@/types/api';

export interface CreateOrderItemInput {
  ticket_type_id: number;
  quantity: number;
}

export interface AdminOrderQueryParams {
  status?: OrderStatus | '';
  page?: number;
}

export const orderService = {
  async createOrder(
    eventId: number,
    items: CreateOrderItemInput[],
  ): Promise<{ message: string; data: Order }> {
    const { data } = await apiClient.post<{ message: string; data: Order }>(
      `/events/${eventId}/orders`,
      { items },
    );
    return data;
  },

  async getMyOrders(page = 1): Promise<PaginatedResponse<Order>> {
    const { data } = await apiClient.get<LaravelResourcePaginated<Order>>('/my/orders', {
      params: { page },
    });
    return normalizePaginatedResponse(data);
  },

  async getMyOrderById(orderId: number | string): Promise<Order> {
    const { data } = await apiClient.get<{ data: Order }>(`/my/orders/${orderId}`);
    return data.data;
  },

  async uploadPaymentProof(
    orderId: number,
    file: File,
    paymentNote?: string,
    onUploadProgress?: (percent: number) => void,
  ): Promise<{ message: string; data: Order }> {
    const formData = new FormData();
    formData.append('payment_proof', file);
    if (paymentNote && paymentNote.trim()) {
      formData.append('payment_note', paymentNote.trim());
    }

    const { data } = await apiClient.post<{ message: string; data: Order }>(
      `/my/orders/${orderId}/payment-proof`,
      formData,
      {
        headers: { 'Content-Type': 'multipart/form-data' },
        onUploadProgress: (progressEvent) => {
          if (onUploadProgress && progressEvent.total) {
            const pct = Math.round((progressEvent.loaded * 100) / progressEvent.total);
            onUploadProgress(pct);
          }
        },
      },
    );
    return data;
  },

  async cancelMyOrder(orderId: number): Promise<{ message: string }> {
    const { data } = await apiClient.post<{ message: string }>(`/my/orders/${orderId}/cancel`);
    return data;
  },

  async getAdminOrders(params: AdminOrderQueryParams = {}): Promise<PaginatedResponse<Order>> {
    const cleanParams = Object.fromEntries(
      Object.entries(params).filter(([, v]) => v !== '' && v !== undefined && v !== null),
    );
    const { data } = await apiClient.get<LaravelResourcePaginated<Order>>('/admin/orders', {
      params: cleanParams,
    });
    return normalizePaginatedResponse(data);
  },

  async getAdminOrderById(orderId: number | string): Promise<Order> {
    const { data } = await apiClient.get<{ data: Order }>(`/admin/orders/${orderId}`);
    return data.data;
  },

  async verifyPayment(orderId: number): Promise<{ message: string; data: Order }> {
    const { data } = await apiClient.post<{ message: string; data: Order }>(
      `/admin/orders/${orderId}/verify`,
    );
    return data;
  },

  async rejectPayment(orderId: number, reason: string): Promise<{ message: string; data: Order }> {
    const { data } = await apiClient.post<{ message: string; data: Order }>(
      `/admin/orders/${orderId}/reject-payment`,
      { reason },
    );
    return data;
  },
};

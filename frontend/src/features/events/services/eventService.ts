import { apiClient } from '@/lib/axios';
import { normalizePaginatedResponse, toApiDateTime } from '@/lib/utils';
import type {
  EventItem,
  EventStatus,
  LaravelResourcePaginated,
  PaginatedResponse,
  TicketType,
} from '@/types/api';

export interface PublicEventQueryParams {
  search?: string;
  category_id?: number | string;
  city?: string;
  date?: string;
  page?: number;
}

export interface AdminEventQueryParams {
  status?: EventStatus | '';
  page?: number;
}

export interface TicketTypeInput {
  name: string;
  description?: string | null;
  price: number;
  quota: number;
}

export interface EventMutationPayload {
  category_id: number;
  title: string;
  description: string;
  poster?: File | null;
  venue_name: string;
  address: string;
  city: string;
  starts_at: string;
  ends_at: string;
  organizer_name: string;
  organizer_contact?: string | null;
  ticket_types: TicketTypeInput[];
}

export interface AdminEventUpdatePayload {
  category_id?: number;
  title?: string;
  description?: string;
  poster?: File | null;
  venue_name?: string;
  address?: string;
  city?: string;
  starts_at?: string;
  ends_at?: string;
  organizer_name?: string;
  organizer_contact?: string | null;
  is_published?: boolean;
  status?: 'approved' | 'cancelled' | 'completed';
}

function buildEventFormData(payload: EventMutationPayload, methodOverride?: 'PUT'): FormData {
  const formData = new FormData();
  if (methodOverride) {
    formData.append('_method', methodOverride);
  }
  formData.append('category_id', String(payload.category_id));
  formData.append('title', payload.title);
  formData.append('description', payload.description);
  formData.append('venue_name', payload.venue_name);
  formData.append('address', payload.address);
  formData.append('city', payload.city);
  formData.append('starts_at', toApiDateTime(payload.starts_at));
  formData.append('ends_at', toApiDateTime(payload.ends_at));
  formData.append('organizer_name', payload.organizer_name);
  if (payload.organizer_contact) {
    formData.append('organizer_contact', payload.organizer_contact);
  }
  if (payload.poster instanceof File) {
    formData.append('poster', payload.poster);
  }
  payload.ticket_types.forEach((tt, idx) => {
    formData.append(`ticket_types[${idx}][name]`, tt.name);
    if (tt.description) {
      formData.append(`ticket_types[${idx}][description]`, tt.description);
    }
    formData.append(`ticket_types[${idx}][price]`, String(tt.price));
    formData.append(`ticket_types[${idx}][quota]`, String(tt.quota));
  });
  return formData;
}

export const eventService = {
  async getPublicEvents(
    params: PublicEventQueryParams = {},
    signal?: AbortSignal,
  ): Promise<PaginatedResponse<EventItem>> {
    const cleanParams = Object.fromEntries(
      Object.entries(params).filter(([, v]) => v !== '' && v !== undefined && v !== null),
    );
    const { data } = await apiClient.get<LaravelResourcePaginated<EventItem>>('/events', {
      params: cleanParams,
      signal,
    });
    return normalizePaginatedResponse(data);
  },

  async getPublicEventBySlug(slug: string, signal?: AbortSignal): Promise<EventItem> {
    const { data } = await apiClient.get<{ data: EventItem }>(`/events/${slug}`, { signal });
    return data.data;
  },

  async getMyEvents(page = 1): Promise<PaginatedResponse<EventItem>> {
    const { data } = await apiClient.get<LaravelResourcePaginated<EventItem>>('/my/events', {
      params: { page },
    });
    return normalizePaginatedResponse(data);
  },

  async getMyEventById(id: number | string): Promise<EventItem> {
    const { data } = await apiClient.get<{ data: EventItem }>(`/my/events/${id}`);
    return data.data;
  },

  async createMyEvent(
    payload: EventMutationPayload,
  ): Promise<{ message: string; data: EventItem }> {
    const formData = buildEventFormData(payload);
    const { data } = await apiClient.post<{ message: string; data: EventItem }>(
      '/my/events',
      formData,
      { headers: { 'Content-Type': 'multipart/form-data' } },
    );
    return data;
  },

  async updateMyEvent(
    id: number | string,
    payload: EventMutationPayload,
  ): Promise<{ message: string; data: EventItem }> {
    if (payload.poster instanceof File) {
      const formData = buildEventFormData(payload, 'PUT');
      const { data } = await apiClient.post<{ message: string; data: EventItem }>(
        `/my/events/${id}`,
        formData,
        { headers: { 'Content-Type': 'multipart/form-data' } },
      );
      return data;
    }

    const { data } = await apiClient.put<{ message: string; data: EventItem }>(`/my/events/${id}`, {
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
      })),
    });
    return data;
  },

  async deleteMyEvent(id: number): Promise<{ message: string }> {
    const { data } = await apiClient.delete<{ message: string }>(`/my/events/${id}`);
    return data;
  },

  async getAdminSubmissions(page = 1): Promise<PaginatedResponse<EventItem>> {
    const { data } = await apiClient.get<LaravelResourcePaginated<EventItem>>(
      '/admin/event-submissions',
      { params: { page } },
    );
    return normalizePaginatedResponse(data);
  },

  async getAdminEvents(params: AdminEventQueryParams = {}): Promise<PaginatedResponse<EventItem>> {
    const cleanParams = Object.fromEntries(
      Object.entries(params).filter(([, v]) => v !== '' && v !== undefined && v !== null),
    );
    const { data } = await apiClient.get<LaravelResourcePaginated<EventItem>>('/admin/events', {
      params: cleanParams,
    });
    return normalizePaginatedResponse(data);
  },

  async getAdminEventById(id: number | string): Promise<EventItem> {
    const { data } = await apiClient.get<{ data: EventItem }>(`/admin/events/${id}`);
    return data.data;
  },

  async createAdminEvent(
    payload: EventMutationPayload,
  ): Promise<{ message: string; data: EventItem }> {
    const formData = buildEventFormData(payload);
    const { data } = await apiClient.post<{ message: string; data: EventItem }>(
      '/admin/events',
      formData,
      { headers: { 'Content-Type': 'multipart/form-data' } },
    );
    return data;
  },

  async updateAdminEvent(
    id: number | string,
    payload: AdminEventUpdatePayload,
  ): Promise<{ message: string; data: EventItem }> {
    if (payload.poster instanceof File) {
      const formData = new FormData();
      formData.append('_method', 'PUT');
      if (payload.category_id !== undefined)
        formData.append('category_id', String(payload.category_id));
      if (payload.title !== undefined) formData.append('title', payload.title);
      if (payload.description !== undefined) formData.append('description', payload.description);
      if (payload.venue_name !== undefined) formData.append('venue_name', payload.venue_name);
      if (payload.address !== undefined) formData.append('address', payload.address);
      if (payload.city !== undefined) formData.append('city', payload.city);
      if (payload.starts_at !== undefined)
        formData.append('starts_at', toApiDateTime(payload.starts_at));
      if (payload.ends_at !== undefined) formData.append('ends_at', toApiDateTime(payload.ends_at));
      if (payload.organizer_name !== undefined)
        formData.append('organizer_name', payload.organizer_name);
      if (payload.organizer_contact !== undefined && payload.organizer_contact !== null) {
        formData.append('organizer_contact', payload.organizer_contact);
      }
      if (payload.is_published !== undefined) {
        formData.append('is_published', payload.is_published ? '1' : '0');
      }
      if (payload.status !== undefined) formData.append('status', payload.status);
      formData.append('poster', payload.poster);

      const { data } = await apiClient.post<{ message: string; data: EventItem }>(
        `/admin/events/${id}`,
        formData,
        { headers: { 'Content-Type': 'multipart/form-data' } },
      );
      return data;
    }

    const body: Record<string, unknown> = { ...payload };
    delete body.poster;
    if (payload.starts_at) body.starts_at = toApiDateTime(payload.starts_at);
    if (payload.ends_at) body.ends_at = toApiDateTime(payload.ends_at);

    const { data } = await apiClient.put<{ message: string; data: EventItem }>(
      `/admin/events/${id}`,
      body,
    );
    return data;
  },

  async deleteAdminEvent(id: number): Promise<{ message: string }> {
    const { data } = await apiClient.delete<{ message: string }>(`/admin/events/${id}`);
    return data;
  },

  async approveEvent(id: number): Promise<{ message: string; data: EventItem }> {
    const { data } = await apiClient.post<{ message: string; data: EventItem }>(
      `/admin/events/${id}/approve`,
    );
    return data;
  },

  async rejectEvent(id: number, reason: string): Promise<{ message: string; data: EventItem }> {
    const { data } = await apiClient.post<{ message: string; data: EventItem }>(
      `/admin/events/${id}/reject`,
      { reason },
    );
    return data;
  },

  async addTicketType(
    eventId: number,
    payload: TicketTypeInput,
  ): Promise<{ message: string; data: TicketType }> {
    const { data } = await apiClient.post<{ message: string; data: TicketType }>(
      `/admin/events/${eventId}/ticket-types`,
      payload,
    );
    return data;
  },

  async updateTicketType(
    ticketTypeId: number,
    payload: Partial<TicketTypeInput>,
  ): Promise<{ message: string; data: TicketType }> {
    const { data } = await apiClient.put<{ message: string; data: TicketType }>(
      `/admin/ticket-types/${ticketTypeId}`,
      payload,
    );
    return data;
  },

  async deleteTicketType(ticketTypeId: number): Promise<{ message: string }> {
    const { data } = await apiClient.delete<{ message: string }>(
      `/admin/ticket-types/${ticketTypeId}`,
    );
    return data;
  },
};

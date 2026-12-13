import {
  apiClient,
  cleanParams,
  normalizePaginatedResponse,
} from '@/utils/apiClient';
import { toApiDateTime } from '@/utils/formatDate';

export {
  ACCEPTED_IMAGE_TYPES,
  API_BASE_URL,
  APP_NAME,
  APP_TAGLINE,
  ApiError,
  EVENT_STATUS_META,
  MAX_UPLOAD_SIZE_BYTES,
  ORDER_STATUS_META,
  QUERY_KEYS,
  STORAGE_BASE_URL,
  apiClient,
  formatPaymentMethod,
  normalizePaginatedResponse,
  parseApiError,
  queryClient,
  registerUnauthorizedHandler,
  resolveStorageUrl,
} from '@/utils/apiClient';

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
  async syncPaymentStatus(orderId) {
    const { data } = await apiClient.post(`/my/orders/${orderId}/sync-status`);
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
    const { data } = await apiClient.post('/ai/chat', { message, history }, { timeout: 60000 });
    return data.data;
  },
};

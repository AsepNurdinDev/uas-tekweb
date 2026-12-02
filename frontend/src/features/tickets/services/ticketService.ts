import { apiClient } from '@/lib/axios';
import { normalizePaginatedResponse } from '@/lib/utils';
import type { LaravelResourcePaginated, PaginatedResponse, Ticket } from '@/types/api';

export const ticketService = {
  async getMyTickets(page = 1): Promise<PaginatedResponse<Ticket>> {
    const { data } = await apiClient.get<LaravelResourcePaginated<Ticket>>('/my/tickets', {
      params: { page },
    });
    return normalizePaginatedResponse(data);
  },
};

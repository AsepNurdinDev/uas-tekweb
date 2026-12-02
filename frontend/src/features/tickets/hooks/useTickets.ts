import { useQuery } from '@tanstack/react-query';
import { QUERY_KEYS } from '@/lib/constants';
import { ticketService } from '@/features/tickets/services/ticketService';

export function useMyTickets(page = 1) {
  return useQuery({
    queryKey: QUERY_KEYS.myTickets(page),
    queryFn: () => ticketService.getMyTickets(page),
    placeholderData: (prev) => prev,
  });
}

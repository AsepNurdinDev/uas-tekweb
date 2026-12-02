import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { ApiError } from '@/lib/axios';
import { QUERY_KEYS } from '@/lib/constants';
import {
  eventService,
  type AdminEventQueryParams,
  type AdminEventUpdatePayload,
  type EventMutationPayload,
  type PublicEventQueryParams,
  type TicketTypeInput,
} from '@/features/events/services/eventService';

export function usePublicEvents(params: PublicEventQueryParams = {}) {
  return useQuery({
    queryKey: QUERY_KEYS.publicEvents(params as Record<string, unknown>),
    queryFn: ({ signal }) => eventService.getPublicEvents(params, signal),
    placeholderData: (prev) => prev,
  });
}

export function usePublicEventDetail(slug: string) {
  return useQuery({
    queryKey: QUERY_KEYS.publicEventDetail(slug),
    queryFn: ({ signal }) => eventService.getPublicEventBySlug(slug, signal),
    enabled: Boolean(slug),
  });
}

export function useMyEvents(page = 1) {
  return useQuery({
    queryKey: QUERY_KEYS.myEvents(page),
    queryFn: () => eventService.getMyEvents(page),
    placeholderData: (prev) => prev,
  });
}

export function useMyEventDetail(id: number | string) {
  return useQuery({
    queryKey: QUERY_KEYS.myEventDetail(id),
    queryFn: () => eventService.getMyEventById(id),
    enabled: Boolean(id),
  });
}

export function useCreateMyEvent() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: EventMutationPayload) => eventService.createMyEvent(payload),
    onSuccess: (res) => {
      toast.success(res.message || 'Pengajuan event berhasil dikirim.');
      queryClient.invalidateQueries({ queryKey: ['events', 'my'] });
    },
    onError: (err) => {
      toast.error(err instanceof ApiError ? err.message : 'Gagal mengirim pengajuan event.');
    },
  });
}

export function useUpdateMyEvent() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: number | string; payload: EventMutationPayload }) =>
      eventService.updateMyEvent(id, payload),
    onSuccess: (res, vars) => {
      toast.success(res.message || 'Pengajuan event diperbarui.');
      queryClient.invalidateQueries({ queryKey: ['events', 'my'] });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.myEventDetail(vars.id) });
    },
    onError: (err) => {
      toast.error(err instanceof ApiError ? err.message : 'Gagal memperbarui pengajuan.');
    },
  });
}

export function useDeleteMyEvent() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => eventService.deleteMyEvent(id),
    onSuccess: (res) => {
      toast.success(res.message || 'Pengajuan event berhasil dihapus.');
      queryClient.invalidateQueries({ queryKey: ['events', 'my'] });
    },
    onError: (err) => {
      toast.error(err instanceof ApiError ? err.message : 'Gagal menghapus pengajuan.');
    },
  });
}

export function useAdminSubmissions(page = 1) {
  return useQuery({
    queryKey: QUERY_KEYS.adminSubmissions(page),
    queryFn: () => eventService.getAdminSubmissions(page),
    placeholderData: (prev) => prev,
  });
}

export function useAdminEvents(params: AdminEventQueryParams = {}) {
  return useQuery({
    queryKey: QUERY_KEYS.adminEvents(params as Record<string, unknown>),
    queryFn: () => eventService.getAdminEvents(params),
    placeholderData: (prev) => prev,
  });
}

export function useAdminEventDetail(id: number | string) {
  return useQuery({
    queryKey: QUERY_KEYS.adminEventDetail(id),
    queryFn: () => eventService.getAdminEventById(id),
    enabled: Boolean(id),
  });
}

export function useCreateAdminEvent() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: EventMutationPayload) => eventService.createAdminEvent(payload),
    onSuccess: (res) => {
      toast.success(res.message || 'Event berhasil dibuat dan dipublikasikan.');
      queryClient.invalidateQueries({ queryKey: ['admin', 'events'] });
      queryClient.invalidateQueries({ queryKey: ['events', 'public'] });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.adminDashboard });
    },
    onError: (err) => {
      toast.error(err instanceof ApiError ? err.message : 'Gagal membuat event.');
    },
  });
}

export function useUpdateAdminEvent() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: number | string; payload: AdminEventUpdatePayload }) =>
      eventService.updateAdminEvent(id, payload),
    onSuccess: (res, vars) => {
      toast.success(res.message || 'Event berhasil diperbarui.');
      queryClient.invalidateQueries({ queryKey: ['admin', 'events'] });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.adminEventDetail(vars.id) });
      queryClient.invalidateQueries({ queryKey: ['events', 'public'] });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.adminDashboard });
    },
    onError: (err) => {
      toast.error(err instanceof ApiError ? err.message : 'Gagal memperbarui event.');
    },
  });
}

export function useDeleteAdminEvent() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => eventService.deleteAdminEvent(id),
    onSuccess: (res) => {
      toast.success(res.message || 'Event berhasil dihapus.');
      queryClient.invalidateQueries({ queryKey: ['admin', 'events'] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'submissions'] });
      queryClient.invalidateQueries({ queryKey: ['events', 'public'] });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.adminDashboard });
    },
    onError: (err) => {
      toast.error(err instanceof ApiError ? err.message : 'Gagal menghapus event.');
    },
  });
}

export function useApproveEvent() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => eventService.approveEvent(id),
    onSuccess: (res) => {
      toast.success(res.message || 'Event disetujui dan dipublikasikan.');
      queryClient.invalidateQueries({ queryKey: ['admin', 'submissions'] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'events'] });
      queryClient.invalidateQueries({ queryKey: ['events', 'public'] });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.adminDashboard });
    },
    onError: (err) => {
      toast.error(err instanceof ApiError ? err.message : 'Gagal menyetujui event.');
    },
  });
}

export function useRejectEvent() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, reason }: { id: number; reason: string }) =>
      eventService.rejectEvent(id, reason),
    onSuccess: (res) => {
      toast.success(res.message || 'Pengajuan event ditolak.');
      queryClient.invalidateQueries({ queryKey: ['admin', 'submissions'] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'events'] });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.adminDashboard });
    },
    onError: (err) => {
      toast.error(err instanceof ApiError ? err.message : 'Gagal menolak pengajuan event.');
    },
  });
}

export function useAddTicketType() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ eventId, payload }: { eventId: number; payload: TicketTypeInput }) =>
      eventService.addTicketType(eventId, payload),
    onSuccess: (res, vars) => {
      toast.success(res.message || 'Jenis tiket ditambahkan.');
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.adminEventDetail(vars.eventId) });
      queryClient.invalidateQueries({ queryKey: ['admin', 'events'] });
    },
    onError: (err) => {
      toast.error(err instanceof ApiError ? err.message : 'Gagal menambah jenis tiket.');
    },
  });
}

export function useUpdateTicketType(eventId: number | string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      ticketTypeId,
      payload,
    }: {
      ticketTypeId: number;
      payload: Partial<TicketTypeInput>;
    }) => eventService.updateTicketType(ticketTypeId, payload),
    onSuccess: (res) => {
      toast.success(res.message || 'Jenis tiket diperbarui.');
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.adminEventDetail(eventId) });
      queryClient.invalidateQueries({ queryKey: ['admin', 'events'] });
    },
    onError: (err) => {
      toast.error(err instanceof ApiError ? err.message : 'Gagal memperbarui jenis tiket.');
    },
  });
}

export function useDeleteTicketType(eventId: number | string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (ticketTypeId: number) => eventService.deleteTicketType(ticketTypeId),
    onSuccess: (res) => {
      toast.success(res.message || 'Jenis tiket dihapus.');
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.adminEventDetail(eventId) });
      queryClient.invalidateQueries({ queryKey: ['admin', 'events'] });
    },
    onError: (err) => {
      toast.error(err instanceof ApiError ? err.message : 'Gagal menghapus jenis tiket.');
    },
  });
}

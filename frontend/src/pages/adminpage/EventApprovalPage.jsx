import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Calendar, CheckCircle2, ClipboardCheck, Eye, MapPin, XCircle } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { z } from 'zod';
import { EmptyState, ErrorState, TableSkeleton } from '@/components/common/Feedback';
import { FormField } from '@/components/common/FormFields';
import {
  ConfirmDialog,
  EventStatusBadge,
  PageHeader,
  Pagination,
} from '@/components/common/PageElements';
import {
  Button,
  Card,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Textarea,
} from '@/components/common/ui';
import { ApiError, eventApi, QUERY_KEYS, resolveStorageUrl } from '@/utils/api';
import {
  formatCurrency,
  formatDate,
  formatDateRange,
  formatTicketSalePeriod,
} from '@/utils/formatDate';

const rejectSchema = z.object({
  reason: z.string().trim().min(5, 'Alasan penolakan minimal 5 karakter.').max(1000),
});

export default function EventApprovalPage() {
  const [page, setPage] = useState(1);
  const [reviewEvent, setReviewEvent] = useState(null);
  const [approveTarget, setApproveTarget] = useState(null);
  const [rejectTarget, setRejectTarget] = useState(null);
  const queryClient = useQueryClient();

  const submissionsQuery = useQuery({
    queryKey: QUERY_KEYS.adminSubmissions(page),
    queryFn: () => eventApi.getAdminSubmissions(page),
    placeholderData: (prev) => prev,
  });

  const approveMutation = useMutation({
    mutationFn: (id) => eventApi.approveEvent(id),
    onSuccess: (res) => {
      toast.success(res.message || 'Event disetujui dan dipublikasikan.');
      queryClient.invalidateQueries({ queryKey: ['admin', 'submissions'] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'events'] });
      queryClient.invalidateQueries({ queryKey: ['events', 'public'] });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.adminDashboard });
      setApproveTarget(null);
    },
    onError: (err) => {
      toast.error(err instanceof ApiError ? err.message : 'Gagal menyetujui event.');
    },
  });

  const rejectMutation = useMutation({
    mutationFn: ({ id, reason }) => eventApi.rejectEvent(id, reason),
    onSuccess: (res) => {
      toast.success(res.message || 'Pengajuan event ditolak.');
      queryClient.invalidateQueries({ queryKey: ['admin', 'submissions'] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'events'] });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.adminDashboard });
      setRejectTarget(null);
    },
    onError: (err) => {
      toast.error(err instanceof ApiError ? err.message : 'Gagal menolak pengajuan event.');
    },
  });

  const rejectForm = useForm({
    resolver: zodResolver(rejectSchema),
    defaultValues: { reason: '' },
  });

  const submissions = submissionsQuery.data?.data ?? [];

  const openReject = (event) => {
    rejectForm.reset({ reason: '' });
    setRejectTarget(event);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Moderasi Pengajuan Event"
        description="Tinjau pengajuan event dari anggota komunitas sebelum dipublikasikan."
      />

      {submissionsQuery.isLoading ? (
        <TableSkeleton rows={4} cols={4} />
      ) : submissionsQuery.isError ? (
        <ErrorState
          message={submissionsQuery.error.message}
          onRetry={() => submissionsQuery.refetch()}
        />
      ) : submissions.length === 0 ? (
        <EmptyState
          icon={<ClipboardCheck className="h-6 w-6" />}
          title="Tidak ada pengajuan pending"
          description="Seluruh pengajuan event komunitas telah selesai dimoderasi."
        />
      ) : (
        <div className="space-y-4">
          {submissions.map((event) => {
            const poster = resolveStorageUrl(event.poster_url ?? event.poster_path);
            return (
              <Card key={event.id} className="overflow-hidden p-5">
                <div className="flex flex-col gap-4 md:flex-row md:items-center">
                  <div className="h-28 w-full shrink-0 overflow-hidden rounded-lg bg-slate-100 md:h-24 md:w-36">
                    {poster ? (
                      <img src={poster} alt={event.title} className="h-full w-full object-cover" />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-slate-400">
                        <Calendar className="h-6 w-6" />
                      </div>
                    )}
                  </div>

                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <EventStatusBadge status={event.status} />
                      {event.category && (
                        <span className="text-xs font-medium text-indigo-700">
                          {event.category.name}
                        </span>
                      )}
                      <span className="text-xs text-slate-400">
                        Diajukan {formatDate(event.created_at)}
                        {event.user?.name ? ` oleh ${event.user.name}` : ''}
                      </span>
                    </div>

                    <h3 className="text-base font-semibold text-slate-900">{event.title}</h3>
                    <p className="line-clamp-2 text-xs text-slate-600">{event.description}</p>

                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="h-3.5 w-3.5" />
                        {formatDate(event.starts_at, 'dd MMM yyyy, HH:mm')}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5" />
                        {event.venue_name}, {event.city}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <Button variant="outline" size="sm" onClick={() => setReviewEvent(event)}>
                      <Eye className="h-3.5 w-3.5" />
                      Tinjau
                    </Button>
                    <Button variant="success" size="sm" onClick={() => setApproveTarget(event)}>
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Setujui
                    </Button>
                    <Button variant="destructive" size="sm" onClick={() => openReject(event)}>
                      <XCircle className="h-3.5 w-3.5" />
                      Tolak
                    </Button>
                  </div>
                </div>
              </Card>
            );
          })}

          <Pagination meta={submissionsQuery.data?.meta} onPageChange={setPage} />
        </div>
      )}

      <Dialog open={Boolean(reviewEvent)} onOpenChange={(open) => !open && setReviewEvent(null)}>
        <DialogContent className="max-w-2xl">
          {reviewEvent && (
            <>
              <DialogHeader>
                <div className="mb-1">
                  <EventStatusBadge status={reviewEvent.status} />
                </div>
                <DialogTitle>{reviewEvent.title}</DialogTitle>
                <DialogDescription>
                  {formatDateRange(reviewEvent.starts_at, reviewEvent.ends_at)} •{' '}
                  {reviewEvent.venue_name}, {reviewEvent.city}
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-4 text-sm">
                {reviewEvent.poster_url && (
                  <img
                    src={resolveStorageUrl(reviewEvent.poster_url)}
                    alt={reviewEvent.title}
                    className="max-h-64 w-full rounded-lg bg-slate-100 object-contain"
                  />
                )}
                <p className="whitespace-pre-line text-slate-600">{reviewEvent.description}</p>
                {reviewEvent.ticket_types && reviewEvent.ticket_types.length > 0 && (
                  <div className="divide-y divide-slate-100 rounded-lg border border-slate-200">
                    {reviewEvent.ticket_types.map((tt) => {
                      const period = formatTicketSalePeriod(tt.sales_starts_at, tt.sales_ends_at);
                      return (
                        <div key={tt.id} className="flex items-center justify-between px-3 py-2">
                          <div>
                            <p className="font-medium text-slate-900">{tt.name}</p>
                            <p className="text-xs text-slate-500">Kuota: {tt.quota}</p>
                            {period && <p className="text-[11px] text-slate-500">{period}</p>}
                          </div>
                          <span className="font-semibold text-indigo-700">
                            {formatCurrency(tt.price)}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <DialogFooter>
                <Button
                  variant="destructive"
                  onClick={() => {
                    const target = reviewEvent;
                    setReviewEvent(null);
                    openReject(target);
                  }}
                >
                  Tolak Pengajuan
                </Button>
                <Button
                  variant="success"
                  onClick={() => {
                    const target = reviewEvent;
                    setReviewEvent(null);
                    setApproveTarget(target);
                  }}
                >
                  Setujui & Publikasikan
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(approveTarget)}
        onOpenChange={(open) => !open && setApproveTarget(null)}
        title="Setujui & Publikasikan Event?"
        description={`Event "${approveTarget?.title ?? ''}" akan langsung tampil di situs publik dan dapat dipesan tiketnya.`}
        confirmLabel="Ya, Setujui"
        variant="success"
        isLoading={approveMutation.isPending}
        onConfirm={() => approveTarget && approveMutation.mutate(approveTarget.id)}
      />

      <Dialog open={Boolean(rejectTarget)} onOpenChange={(open) => !open && setRejectTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Tolak Pengajuan Event</DialogTitle>
            <DialogDescription>
              Berikan alasan penolakan untuk &quot;{rejectTarget?.title ?? ''}&quot;.
            </DialogDescription>
          </DialogHeader>
          <form
            onSubmit={rejectForm.handleSubmit(
              (values) => rejectTarget && rejectMutation.mutate({ id: rejectTarget.id, reason: values.reason }),
            )}
            className="space-y-4"
          >
            <FormField
              id="reject-reason"
              label="Alasan Penolakan"
              required
              error={rejectForm.formState.errors.reason?.message}
            >
              <Textarea
                id="reject-reason"
                rows={4}
                placeholder="Contoh: Poster tidak sesuai atau informasi lokasi belum lengkap..."
                {...rejectForm.register('reason')}
              />
            </FormField>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setRejectTarget(null)}
                disabled={rejectMutation.isPending}
              >
                Batal
              </Button>
              <Button type="submit" variant="destructive" isLoading={rejectMutation.isPending}>
                Tolak Pengajuan
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

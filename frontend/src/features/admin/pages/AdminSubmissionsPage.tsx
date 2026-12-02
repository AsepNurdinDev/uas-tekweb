import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { Calendar, CheckCircle2, ClipboardCheck, Eye, MapPin, XCircle } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { EmptyState } from '@/components/feedback/EmptyState';
import { ErrorState } from '@/components/feedback/ErrorState';
import { TableSkeleton } from '@/components/feedback/LoadingState';
import { FormField } from '@/components/forms/FormField';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { PageHeader } from '@/components/shared/PageHeader';
import { Pagination } from '@/components/shared/Pagination';
import { EventStatusBadge } from '@/components/shared/StatusBadge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import {
  useAdminSubmissions,
  useApproveEvent,
  useRejectEvent,
} from '@/features/events/hooks/useEvents';
import {
  rejectReasonSchema,
  type RejectReasonFormValues,
} from '@/features/events/schemas/eventSchema';
import { formatCurrency, formatDate, formatDateRange, resolveStorageUrl } from '@/lib/utils';
import type { EventItem } from '@/types/api';

export default function AdminSubmissionsPage() {
  const [page, setPage] = useState(1);
  const [reviewEvent, setReviewEvent] = useState<EventItem | null>(null);
  const [approveTarget, setApproveTarget] = useState<EventItem | null>(null);
  const [rejectTarget, setRejectTarget] = useState<EventItem | null>(null);

  const submissionsQuery = useAdminSubmissions(page);
  const approveMutation = useApproveEvent();
  const rejectMutation = useRejectEvent();

  const rejectForm = useForm<RejectReasonFormValues>({
    resolver: zodResolver(rejectReasonSchema),
    defaultValues: { reason: '' },
  });

  const submissions = submissionsQuery.data?.data ?? [];

  const openReject = (event: EventItem) => {
    rejectForm.reset({ reason: '' });
    setRejectTarget(event);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Moderasi Pengajuan Event"
        description="Tinjau pengajuan event dari anggota komunitas sebelum dipublikasikan ke katalog."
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
                      <span>Penyelenggara: {event.organizer_name}</span>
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

      {/* Full Review Dialog */}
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
                    src={resolveStorageUrl(reviewEvent.poster_url) ?? undefined}
                    alt={reviewEvent.title}
                    className="max-h-64 w-full rounded-lg bg-slate-100 object-contain"
                  />
                )}
                <p className="whitespace-pre-line text-slate-600">{reviewEvent.description}</p>
                <div className="grid gap-2 rounded-lg bg-slate-50 p-3 text-xs text-slate-600 sm:grid-cols-2">
                  <div>
                    <strong>Alamat:</strong> {reviewEvent.address}
                  </div>
                  <div>
                    <strong>Penyelenggara:</strong> {reviewEvent.organizer_name}
                    {reviewEvent.organizer_contact ? ` (${reviewEvent.organizer_contact})` : ''}
                  </div>
                </div>
                {reviewEvent.ticket_types && reviewEvent.ticket_types.length > 0 && (
                  <div className="divide-y divide-slate-100 rounded-lg border border-slate-200">
                    {reviewEvent.ticket_types.map((tt) => (
                      <div key={tt.id} className="flex items-center justify-between px-3 py-2">
                        <div>
                          <p className="font-medium text-slate-900">{tt.name}</p>
                          <p className="text-xs text-slate-500">Kuota: {tt.quota}</p>
                        </div>
                        <span className="font-semibold text-indigo-700">
                          {formatCurrency(tt.price)}
                        </span>
                      </div>
                    ))}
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

      {/* Approve Confirm */}
      <ConfirmDialog
        open={Boolean(approveTarget)}
        onOpenChange={(open) => !open && setApproveTarget(null)}
        title="Setujui & Publikasikan Event?"
        description={`Event "${approveTarget?.title ?? ''}" akan langsung tampil di katalog publik dan dapat dipesan tiketnya.`}
        confirmLabel="Ya, Setujui"
        variant="success"
        isLoading={approveMutation.isPending}
        onConfirm={() => {
          if (!approveTarget) return;
          approveMutation.mutate(approveTarget.id, {
            onSuccess: () => setApproveTarget(null),
          });
        }}
      />

      {/* Reject Reason Dialog */}
      <Dialog open={Boolean(rejectTarget)} onOpenChange={(open) => !open && setRejectTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Tolak Pengajuan Event</DialogTitle>
            <DialogDescription>
              Berikan alasan penolakan yang jelas untuk "{rejectTarget?.title ?? ''}".
            </DialogDescription>
          </DialogHeader>
          <form
            onSubmit={rejectForm.handleSubmit((values) => {
              if (!rejectTarget) return;
              rejectMutation.mutate(
                { id: rejectTarget.id, reason: values.reason },
                { onSuccess: () => setRejectTarget(null) },
              );
            })}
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
                placeholder="Contoh: Poster tidak sesuai ketentuan atau informasi lokasi belum lengkap..."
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

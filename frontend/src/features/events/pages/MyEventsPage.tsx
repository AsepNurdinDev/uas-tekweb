import { useState } from 'react';
import { Calendar, CalendarPlus, Eye, MapPin, Pencil, RotateCw, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { EmptyState } from '@/components/feedback/EmptyState';
import { ErrorState } from '@/components/feedback/ErrorState';
import { TableSkeleton } from '@/components/feedback/LoadingState';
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
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { useDeleteMyEvent, useMyEvents } from '@/features/events/hooks/useEvents';
import { formatCurrency, formatDate, formatDateRange, resolveStorageUrl } from '@/lib/utils';
import type { EventItem } from '@/types/api';

export default function MyEventsPage() {
  const [page, setPage] = useState(1);
  const [selectedEvent, setSelectedEvent] = useState<EventItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<EventItem | null>(null);

  const myEventsQuery = useMyEvents(page);
  const deleteMutation = useDeleteMyEvent();

  const events = myEventsQuery.data?.data ?? [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Pengajuan Event Saya"
        description="Pantau status persetujuan event komunitas yang Anda ajukan."
        actions={
          <Button asChild>
            <Link to="/dashboard/events/new">
              <CalendarPlus className="h-4 w-4" />
              Ajukan Event Baru
            </Link>
          </Button>
        }
      />

      {myEventsQuery.isLoading ? (
        <TableSkeleton rows={5} cols={4} />
      ) : myEventsQuery.isError ? (
        <ErrorState message={myEventsQuery.error.message} onRetry={() => myEventsQuery.refetch()} />
      ) : events.length === 0 ? (
        <EmptyState
          title="Belum ada event yang Anda ajukan"
          description="Ajukan seminar, workshop, atau kegiatan komunitas agar tampil di katalog publik."
          action={
            <Button asChild>
              <Link to="/dashboard/events/new">
                <CalendarPlus className="h-4 w-4" />
                Ajukan Event Pertama
              </Link>
            </Button>
          }
        />
      ) : (
        <div className="space-y-4">
          {events.map((event) => {
            const poster = resolveStorageUrl(event.poster_url ?? event.poster_path);
            const canEdit = event.status === 'pending' || event.status === 'rejected';
            const canDelete = event.status !== 'approved';

            return (
              <Card key={event.id} className="overflow-hidden">
                <div className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:p-5">
                  <div className="h-28 w-full shrink-0 overflow-hidden rounded-lg bg-slate-100 sm:h-24 sm:w-36">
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

                    <h3 className="truncate text-base font-semibold text-slate-900">
                      {event.title}
                    </h3>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="h-3.5 w-3.5" />
                        {formatDate(event.starts_at, 'dd MMM yyyy, HH:mm')}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5" />
                        {event.venue_name}, {event.city}
                      </span>
                    </div>

                    {event.status === 'rejected' && event.admin_note && (
                      <div className="mt-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                        <strong>Alasan penolakan:</strong> {event.admin_note}
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 sm:flex-col sm:items-end lg:flex-row">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setSelectedEvent(event)}
                    >
                      <Eye className="h-3.5 w-3.5" />
                      Detail
                    </Button>

                    {event.status === 'approved' && (
                      <Button variant="outline" size="sm" asChild>
                        <Link to={`/events/${event.slug}`}>Halaman Publik</Link>
                      </Button>
                    )}

                    {canEdit && (
                      <Button variant="outline" size="sm" asChild>
                        <Link to={`/dashboard/events/${event.id}/edit`}>
                          {event.status === 'rejected' ? (
                            <>
                              <RotateCw className="h-3.5 w-3.5" />
                              Ajukan Ulang
                            </>
                          ) : (
                            <>
                              <Pencil className="h-3.5 w-3.5" />
                              Edit
                            </>
                          )}
                        </Link>
                      </Button>
                    )}

                    {canDelete && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => setDeleteTarget(event)}
                        className="text-red-600 hover:bg-red-50 hover:text-red-700"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Hapus
                      </Button>
                    )}
                  </div>
                </div>
              </Card>
            );
          })}

          <Pagination meta={myEventsQuery.data?.meta} onPageChange={setPage} />
        </div>
      )}

      {/* Detail Dialog */}
      <Dialog
        open={Boolean(selectedEvent)}
        onOpenChange={(open) => !open && setSelectedEvent(null)}
      >
        <DialogContent className="max-w-2xl">
          {selectedEvent && (
            <>
              <DialogHeader>
                <div className="mb-1">
                  <EventStatusBadge status={selectedEvent.status} />
                </div>
                <DialogTitle>{selectedEvent.title}</DialogTitle>
                <DialogDescription>
                  {formatDateRange(selectedEvent.starts_at, selectedEvent.ends_at)} •{' '}
                  {selectedEvent.venue_name}, {selectedEvent.city}
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-4 text-sm">
                {selectedEvent.poster_url && (
                  <img
                    src={resolveStorageUrl(selectedEvent.poster_url) ?? undefined}
                    alt={selectedEvent.title}
                    className="max-h-56 w-full rounded-lg object-cover"
                  />
                )}
                <p className="whitespace-pre-line text-slate-600">{selectedEvent.description}</p>
                <div className="grid gap-2 rounded-lg bg-slate-50 p-3 text-xs text-slate-600 sm:grid-cols-2">
                  <div>
                    <span className="font-semibold text-slate-800">Alamat:</span>{' '}
                    {selectedEvent.address}
                  </div>
                  <div>
                    <span className="font-semibold text-slate-800">Penyelenggara:</span>{' '}
                    {selectedEvent.organizer_name}
                    {selectedEvent.organizer_contact ? ` (${selectedEvent.organizer_contact})` : ''}
                  </div>
                </div>

                {selectedEvent.ticket_types && selectedEvent.ticket_types.length > 0 && (
                  <div className="space-y-2">
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Jenis Tiket
                    </p>
                    <div className="divide-y divide-slate-100 rounded-lg border border-slate-200">
                      {selectedEvent.ticket_types.map((tt) => (
                        <div key={tt.id} className="flex items-center justify-between px-3 py-2">
                          <div>
                            <p className="font-medium text-slate-900">{tt.name}</p>
                            <p className="text-xs text-slate-500">
                              Kuota: {tt.quota} • Terjual: {tt.sold}
                            </p>
                          </div>
                          <span className="font-semibold text-indigo-700">
                            {formatCurrency(tt.price)}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Delete Confirm */}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Hapus Pengajuan Event?"
        description={`Pengajuan "${deleteTarget?.title ?? ''}" akan dihapus secara permanen.`}
        confirmLabel="Ya, Hapus"
        variant="destructive"
        isLoading={deleteMutation.isPending}
        onConfirm={() => {
          if (!deleteTarget) return;
          deleteMutation.mutate(deleteTarget.id, {
            onSuccess: () => setDeleteTarget(null),
          });
        }}
      />
    </div>
  );
}

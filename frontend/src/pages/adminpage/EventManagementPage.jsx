import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CalendarPlus, CheckCircle2, Eye, Search, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { EmptyState, ErrorState, TableSkeleton } from '@/components/common/Feedback';
import {
  ConfirmDialog,
  EventStatusBadge,
  PageHeader,
  Pagination,
} from '@/components/common/PageElements';
import {
  Badge,
  Button,
  Card,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  Input,
  Select,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/common/ui';
import { ApiError, eventApi, QUERY_KEYS, resolveStorageUrl } from '@/utils/api';
import {
  formatCurrency,
  formatDate,
  formatDateRange,
  formatTicketSalePeriod,
  getTotalAvailableTickets,
} from '@/utils/formatDate';

export default function EventManagementPage() {
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [detailEvent, setDetailEvent] = useState(null);
  const [approveTarget, setApproveTarget] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const queryClient = useQueryClient();

  const eventsQuery = useQuery({
    queryKey: QUERY_KEYS.adminEvents({ status, page }),
    queryFn: () => eventApi.getAdminEvents({ status, page }),
    placeholderData: (prev) => prev,
  });

  const approveMutation = useMutation({
    mutationFn: (id) => eventApi.approveEvent(id),
    onSuccess: (res) => {
      toast.success(res.message || 'Event disetujui dan dipublikasikan.');
      queryClient.invalidateQueries({ queryKey: ['admin', 'events'] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'submissions'] });
      queryClient.invalidateQueries({ queryKey: ['events', 'public'] });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.adminDashboard });
      setApproveTarget(null);
    },
    onError: (err) => {
      toast.error(err instanceof ApiError ? err.message : 'Gagal menyetujui event.');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => eventApi.deleteAdminEvent(id),
    onSuccess: (res) => {
      toast.success(res.message || 'Event dihapus.');
      queryClient.invalidateQueries({ queryKey: ['admin', 'events'] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'submissions'] });
      queryClient.invalidateQueries({ queryKey: ['events', 'public'] });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.adminDashboard });
      setDeleteTarget(null);
    },
    onError: (err) => {
      toast.error(err instanceof ApiError ? err.message : 'Gagal menghapus event.');
    },
  });

  const filteredEvents = useMemo(() => {
    const items = eventsQuery.data?.data ?? [];
    const q = searchTerm.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (ev) =>
        ev.title.toLowerCase().includes(q) ||
        ev.city.toLowerCase().includes(q) ||
        ev.organizer_name.toLowerCase().includes(q),
    );
  }, [eventsQuery.data?.data, searchTerm]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Kelola Event"
        description="Kelola seluruh event komunitas, publikasi, kuota tiket, dan status acara."
        actions={
          <Button asChild>
            <Link to="/admin/events/create">
              <CalendarPlus className="h-4 w-4" />
              Tambah Event
            </Link>
          </Button>
        }
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 sm:max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <Input
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Cari judul, kota, atau penyelenggara..."
            aria-label="Cari event"
            className="pl-9"
          />
        </div>
        <div className="w-full sm:w-52">
          <Select
            aria-label="Filter status event"
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
          >
            <option value="">Semua Status</option>
            <option value="pending">Pending</option>
            <option value="approved">Disetujui</option>
            <option value="rejected">Ditolak</option>
            <option value="cancelled">Dibatalkan</option>
            <option value="completed">Selesai</option>
          </Select>
        </div>
      </div>

      {eventsQuery.isLoading ? (
        <TableSkeleton rows={6} cols={5} />
      ) : eventsQuery.isError ? (
        <ErrorState message={eventsQuery.error.message} onRetry={() => eventsQuery.refetch()} />
      ) : filteredEvents.length === 0 ? (
        <EmptyState
          title="Tidak ada event ditemukan"
          description="Coba ubah filter status atau buat event baru."
          action={
            <Button asChild>
              <Link to="/admin/events/create">Tambah Event Baru</Link>
            </Button>
          }
        />
      ) : (
        <Card className="overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Event</TableHead>
                <TableHead>Jadwal & Kota</TableHead>
                <TableHead>Kuota Tersedia</TableHead>
                <TableHead>Status & Publikasi</TableHead>
                <TableHead className="text-right">Aksi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredEvents.map((ev) => (
                <TableRow key={ev.id}>
                  <TableCell>
                    <p className="font-semibold text-slate-900">{ev.title}</p>
                    <p className="text-xs text-slate-500">
                      {ev.category?.name ?? '-'} • {ev.organizer_name}
                    </p>
                  </TableCell>
                  <TableCell className="whitespace-nowrap">
                    <p className="text-sm text-slate-800">{formatDate(ev.starts_at)}</p>
                    <p className="text-xs text-slate-500">{ev.city}</p>
                  </TableCell>
                  <TableCell className="text-xs">
                    <p className="font-semibold text-slate-800">
                      {getTotalAvailableTickets(ev.ticket_types)} tiket
                    </p>
                    <p className="text-slate-500">{ev.ticket_types?.length ?? 0} tipe</p>
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-col items-start gap-1">
                      <EventStatusBadge status={ev.status} />
                      {ev.status === 'approved' && (
                        <Badge variant={ev.is_published === false ? 'warning' : 'outline'}>
                          {ev.is_published === false ? 'Tersembunyi (Draft)' : 'Tampil di Publik'}
                        </Badge>
                      )}
                    </div>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="inline-flex items-center gap-1.5">
                      {ev.status === 'pending' && (
                        <Button
                          variant="success"
                          size="sm"
                          onClick={() => setApproveTarget(ev)}
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Setujui
                        </Button>
                      )}
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={`Detail ${ev.title}`}
                        onClick={() => setDetailEvent(ev)}
                      >
                        <Eye className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={`Hapus ${ev.title}`}
                        onClick={() => setDeleteTarget(ev)}
                        className="text-red-600 hover:bg-red-50 hover:text-red-700"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>

          <div className="p-4">
            <Pagination meta={eventsQuery.data?.meta} onPageChange={setPage} />
          </div>
        </Card>
      )}

      <Dialog open={Boolean(detailEvent)} onOpenChange={(open) => !open && setDetailEvent(null)}>
        <DialogContent className="max-w-2xl">
          {detailEvent && (
            <>
              <DialogHeader>
                <div className="mb-1">
                  <EventStatusBadge status={detailEvent.status} />
                </div>
                <DialogTitle>{detailEvent.title}</DialogTitle>
                <DialogDescription>
                  {formatDateRange(detailEvent.starts_at, detailEvent.ends_at)} •{' '}
                  {detailEvent.venue_name}, {detailEvent.city}
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-4 text-sm">
                {detailEvent.poster_url && (
                  <img
                    src={resolveStorageUrl(detailEvent.poster_url)}
                    alt={detailEvent.title}
                    className="max-h-56 w-full rounded-lg object-cover"
                  />
                )}
                <p className="whitespace-pre-line text-slate-600">{detailEvent.description}</p>
                {detailEvent.ticket_types && detailEvent.ticket_types.length > 0 && (
                  <div className="divide-y divide-slate-100 rounded-lg border border-slate-200">
                    {detailEvent.ticket_types.map((tt) => {
                      const period = formatTicketSalePeriod(tt.sales_starts_at, tt.sales_ends_at);
                      return (
                        <div key={tt.id} className="flex items-center justify-between px-3 py-2">
                          <div>
                            <p className="font-medium text-slate-900">{tt.name}</p>
                            <p className="text-xs text-slate-500">
                              Terjual {tt.sold} / {tt.quota} (Sisa {tt.available})
                            </p>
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
            </>
          )}
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(approveTarget)}
        onOpenChange={(open) => !open && setApproveTarget(null)}
        title="Setujui & Publikasikan Event?"
        description={`Event "${approveTarget?.title ?? ''}" akan disetujui dan langsung tampil di situs publik.`}
        confirmLabel="Ya, Setujui"
        variant="success"
        isLoading={approveMutation.isPending}
        onConfirm={() => approveTarget && approveMutation.mutate(approveTarget.id)}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Hapus Event Secara Permanen?"
        description={`Event "${deleteTarget?.title ?? ''}" beserta data terkait akan dihapus.`}
        confirmLabel="Ya, Hapus Event"
        variant="destructive"
        isLoading={deleteMutation.isPending}
        onConfirm={() => deleteTarget && deleteMutation.mutate(deleteTarget.id)}
      />
    </div>
  );
}

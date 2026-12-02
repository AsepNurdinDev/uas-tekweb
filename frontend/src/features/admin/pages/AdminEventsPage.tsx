import { useMemo, useState } from 'react';
import { flexRender, getCoreRowModel, useReactTable, type ColumnDef } from '@tanstack/react-table';
import { CalendarPlus, CheckCircle2, Eye, Pencil, Search, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { EmptyState } from '@/components/feedback/EmptyState';
import { ErrorState } from '@/components/feedback/ErrorState';
import { TableSkeleton } from '@/components/feedback/LoadingState';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { PageHeader } from '@/components/shared/PageHeader';
import { Pagination } from '@/components/shared/Pagination';
import { EventStatusBadge } from '@/components/shared/StatusBadge';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  useAdminEvents,
  useApproveEvent,
  useDeleteAdminEvent,
} from '@/features/events/hooks/useEvents';
import {
  formatCurrency,
  formatDate,
  formatDateRange,
  getTotalAvailableTickets,
  resolveStorageUrl,
} from '@/lib/utils';
import type { EventItem, EventStatus } from '@/types/api';

export default function AdminEventsPage() {
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState<EventStatus | ''>('');
  const [searchTerm, setSearchTerm] = useState('');
  const [detailEvent, setDetailEvent] = useState<EventItem | null>(null);
  const [approveTarget, setApproveTarget] = useState<EventItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<EventItem | null>(null);

  const eventsQuery = useAdminEvents({ status, page });
  const approveMutation = useApproveEvent();
  const deleteMutation = useDeleteAdminEvent();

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

  const columns = useMemo<ColumnDef<EventItem>[]>(
    () => [
      {
        accessorKey: 'title',
        header: 'Event',
        cell: ({ row }) => {
          const ev = row.original;
          return (
            <div className="min-w-[200px]">
              <p className="font-semibold text-slate-900">{ev.title}</p>
              <p className="text-xs text-slate-500">
                {ev.category?.name ?? '-'} • {ev.organizer_name}
              </p>
            </div>
          );
        },
      },
      {
        accessorKey: 'starts_at',
        header: 'Jadwal & Kota',
        cell: ({ row }) => (
          <div className="whitespace-nowrap">
            <p className="text-sm text-slate-800">
              {formatDate(row.original.starts_at, 'dd MMM yyyy')}
            </p>
            <p className="text-xs text-slate-500">{row.original.city}</p>
          </div>
        ),
      },
      {
        id: 'tickets',
        header: 'Kuota Tersedia',
        cell: ({ row }) => {
          const available = getTotalAvailableTickets(row.original.ticket_types);
          const typesCount = row.original.ticket_types?.length ?? 0;
          return (
            <div className="text-xs">
              <p className="font-semibold text-slate-800">{available} tiket</p>
              <p className="text-slate-500">{typesCount} tipe</p>
            </div>
          );
        },
      },
      {
        accessorKey: 'status',
        header: 'Status & Publikasi',
        cell: ({ row }) => {
          const ev = row.original;
          return (
            <div className="flex flex-col items-start gap-1">
              <EventStatusBadge status={ev.status} />
              {ev.status === 'approved' && (
                <Badge variant={ev.is_published === false ? 'warning' : 'outline'}>
                  {ev.is_published === false ? 'Tersembunyi (Draft)' : 'Tampil di Publik'}
                </Badge>
              )}
            </div>
          );
        },
      },
      {
        id: 'actions',
        header: 'Aksi',
        cell: ({ row }) => {
          const ev = row.original;
          return (
            <div className="flex items-center gap-1.5">
              {ev.status === 'pending' && (
                <Button variant="success" size="sm" onClick={() => setApproveTarget(ev)}>
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Setujui
                </Button>
              )}
              <Button
                variant="ghost"
                size="icon"
                aria-label={`Lihat detail ${ev.title}`}
                onClick={() => setDetailEvent(ev)}
              >
                <Eye className="h-4 w-4" />
              </Button>
              <Button variant="ghost" size="icon" asChild aria-label={`Edit ${ev.title}`}>
                <Link to={`/admin/events/${ev.id}/edit`}>
                  <Pencil className="h-4 w-4" />
                </Link>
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
          );
        },
      },
    ],
    [],
  );

  const table = useReactTable({
    data: filteredEvents,
    columns,
    getCoreRowModel: getCoreRowModel(),
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Manajemen Event"
        description="Kelola seluruh event komunitas, publikasi, kuota tiket, dan status acara."
        actions={
          <Button asChild>
            <Link to="/admin/events/new">
              <CalendarPlus className="h-4 w-4" />
              Buat Event Baru
            </Link>
          </Button>
        }
      />

      {/* Filters */}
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
              setStatus(e.target.value as EventStatus | '');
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
              <Link to="/admin/events/new">Buat Event Baru</Link>
            </Button>
          }
        />
      ) : (
        <Card className="overflow-hidden">
          <Table>
            <TableHeader>
              {table.getHeaderGroups().map((hg) => (
                <TableRow key={hg.id}>
                  {hg.headers.map((header) => (
                    <TableHead key={header.id}>
                      {flexRender(header.column.columnDef.header, header.getContext())}
                    </TableHead>
                  ))}
                </TableRow>
              ))}
            </TableHeader>
            <TableBody>
              {table.getRowModel().rows.map((row) => (
                <TableRow key={row.id}>
                  {row.getVisibleCells().map((cell) => (
                    <TableCell key={cell.id}>
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </TableCell>
                  ))}
                </TableRow>
              ))}
            </TableBody>
          </Table>

          <div className="p-4">
            <Pagination meta={eventsQuery.data?.meta} onPageChange={setPage} />
          </div>
        </Card>
      )}

      {/* Detail Dialog */}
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
                    src={resolveStorageUrl(detailEvent.poster_url) ?? undefined}
                    alt={detailEvent.title}
                    className="max-h-56 w-full rounded-lg object-cover"
                  />
                )}
                <p className="whitespace-pre-line text-slate-600">{detailEvent.description}</p>
                <div className="grid gap-2 rounded-lg bg-slate-50 p-3 text-xs text-slate-600 sm:grid-cols-2">
                  <div>
                    <strong>Alamat:</strong> {detailEvent.address}
                  </div>
                  <div>
                    <strong>Penyelenggara:</strong> {detailEvent.organizer_name}
                    {detailEvent.organizer_contact ? ` (${detailEvent.organizer_contact})` : ''}
                  </div>
                </div>
                {detailEvent.ticket_types && detailEvent.ticket_types.length > 0 && (
                  <div className="divide-y divide-slate-100 rounded-lg border border-slate-200">
                    {detailEvent.ticket_types.map((tt) => (
                      <div key={tt.id} className="flex items-center justify-between px-3 py-2">
                        <div>
                          <p className="font-medium text-slate-900">{tt.name}</p>
                          <p className="text-xs text-slate-500">
                            Terjual {tt.sold} / {tt.quota} (Sisa {tt.available})
                          </p>
                        </div>
                        <span className="font-semibold text-indigo-700">
                          {formatCurrency(tt.price)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Approve Confirm */}
      <ConfirmDialog
        open={Boolean(approveTarget)}
        onOpenChange={(open) => !open && setApproveTarget(null)}
        title="Setujui & Publikasikan Event?"
        description={`Event "${approveTarget?.title ?? ''}" akan disetujui dan langsung tampil di situs publik.`}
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

      {/* Delete Confirm */}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Hapus Event Secara Permanen?"
        description={`Event "${deleteTarget?.title ?? ''}" beserta data terkait akan dihapus.`}
        confirmLabel="Ya, Hapus Event"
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

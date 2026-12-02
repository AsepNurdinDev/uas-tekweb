import { useState } from 'react';
import { Calendar, MapPin, Printer, Ticket as TicketIcon, User } from 'lucide-react';
import { Link } from 'react-router-dom';
import { EmptyState } from '@/components/feedback/EmptyState';
import { ErrorState } from '@/components/feedback/ErrorState';
import { CardGridSkeleton } from '@/components/feedback/LoadingState';
import { PageHeader } from '@/components/shared/PageHeader';
import { Pagination } from '@/components/shared/Pagination';
import { TicketStatusBadge } from '@/components/shared/StatusBadge';
import { Button } from '@/components/ui/button';
import { useMyTickets } from '@/features/tickets/hooks/useTickets';
import { formatCurrency, formatDateRange, resolveStorageUrl } from '@/lib/utils';
import { useAuthStore } from '@/stores/authStore';

export default function MyTicketsPage() {
  const [page, setPage] = useState(1);
  const user = useAuthStore((s) => s.user);
  const ticketsQuery = useMyTickets(page);

  const tickets = ticketsQuery.data?.data ?? [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Tiket Digital Saya"
        description="Akses seluruh tiket resmi yang telah diterbitkan setelah verifikasi pembayaran."
        actions={
          tickets.length > 0 ? (
            <Button variant="outline" onClick={() => window.print()} className="no-print">
              <Printer className="h-4 w-4" />
              Cetak Tiket
            </Button>
          ) : undefined
        }
      />

      {ticketsQuery.isLoading ? (
        <CardGridSkeleton count={4} className="lg:grid-cols-2" />
      ) : ticketsQuery.isError ? (
        <ErrorState message={ticketsQuery.error.message} onRetry={() => ticketsQuery.refetch()} />
      ) : tickets.length === 0 ? (
        <EmptyState
          icon={<TicketIcon className="h-6 w-6" />}
          title="Belum ada tiket digital"
          description="Tiket akan otomatis diterbitkan setelah Admin memverifikasi bukti pembayaran pesanan Anda."
          action={
            <div className="flex gap-2">
              <Button variant="outline" asChild>
                <Link to="/dashboard/orders">Lihat Pesanan</Link>
              </Button>
              <Button asChild>
                <Link to="/events">Jelajahi Event</Link>
              </Button>
            </div>
          }
        />
      ) : (
        <div className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-2">
            {tickets.map((ticket) => {
              const poster = resolveStorageUrl(
                ticket.event?.poster_url ?? ticket.event?.poster_path,
              );

              return (
                <article
                  key={ticket.id}
                  className="print-ticket-card overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs"
                >
                  {/* Ticket Top Banner */}
                  <div className="flex items-center justify-between border-b border-slate-100 bg-slate-900 px-5 py-3.5 text-white">
                    <div className="flex items-center gap-2">
                      <TicketIcon className="h-4 w-4 text-indigo-300" aria-hidden="true" />
                      <span className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                        E-Ticket Resmi
                      </span>
                    </div>
                    <TicketStatusBadge status={ticket.status} />
                  </div>

                  <div className="grid gap-4 p-5 sm:grid-cols-12">
                    <div className="sm:col-span-4">
                      <div className="aspect-[4/3] overflow-hidden rounded-xl bg-slate-100 sm:aspect-square">
                        {poster ? (
                          <img
                            src={poster}
                            alt={ticket.event?.title ?? 'Event'}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center text-slate-400">
                            <Calendar className="h-8 w-8" />
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="space-y-3 sm:col-span-8">
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-wide text-indigo-700">
                          {ticket.ticket_type?.name ?? 'Tiket Masuk'}
                          {ticket.ticket_type?.price !== undefined
                            ? ` • ${formatCurrency(ticket.ticket_type.price)}`
                            : ''}
                        </p>
                        <h2 className="mt-0.5 text-lg font-bold text-slate-900">
                          {ticket.event?.title ?? `Event #${ticket.event_id}`}
                        </h2>
                      </div>

                      <div className="space-y-1.5 text-xs text-slate-600">
                        {ticket.event && (
                          <>
                            <p className="flex items-start gap-2">
                              <Calendar className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
                              <span>
                                {formatDateRange(ticket.event.starts_at, ticket.event.ends_at)}
                              </span>
                            </p>
                            <p className="flex items-start gap-2">
                              <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
                              <span>
                                {ticket.event.venue_name}, {ticket.event.city}
                              </span>
                            </p>
                          </>
                        )}
                        <p className="flex items-center gap-2">
                          <User className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                          <span>
                            Pemegang: <strong className="text-slate-900">{user?.name}</strong> (
                            {user?.email})
                          </span>
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Ticket Code Footer */}
                  <div className="flex flex-wrap items-center justify-between gap-4 border-t border-dashed border-slate-200 bg-slate-50 px-5 py-4">
                    <div>
                      <p className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
                        Kode Tiket Unik
                      </p>
                      <p className="mt-0.5 font-mono text-base font-bold tracking-wider text-slate-900">
                        {ticket.ticket_code}
                      </p>
                      {ticket.order?.order_code && (
                        <p className="text-[11px] text-slate-500">
                          Order: {ticket.order.order_code}
                        </p>
                      )}
                    </div>

                    {ticket.qr_code_url ? (
                      <img
                        src={resolveStorageUrl(ticket.qr_code_url) ?? undefined}
                        alt={`QR ${ticket.ticket_code}`}
                        className="h-16 w-16 rounded-md border border-slate-200 bg-white p-1"
                      />
                    ) : (
                      <div className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-right">
                        <p className="text-[10px] uppercase tracking-wider text-slate-400">
                          Verifikasi Masuk
                        </p>
                        <p className="text-xs font-semibold text-slate-700">Tunjukkan Kode Tiket</p>
                      </div>
                    )}
                  </div>
                </article>
              );
            })}
          </div>

          <div className="no-print">
            <Pagination meta={ticketsQuery.data?.meta} onPageChange={setPage} />
          </div>
        </div>
      )}
    </div>
  );
}

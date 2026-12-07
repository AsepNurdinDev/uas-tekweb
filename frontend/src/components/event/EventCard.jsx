import { Calendar, MapPin, Ticket } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Badge } from '@/components/common/ui';
import { resolveStorageUrl } from '@/utils/api';
import {
  formatCurrency,
  formatDate,
  getLowestTicketPrice,
  getPurchasableTicketsCount,
  getTicketSaleState,
} from '@/utils/formatDate';

export function EventCard({ event }) {
  const poster = resolveStorageUrl(event.poster_url ?? event.poster_path);
  const lowestPrice = getLowestTicketPrice(event.ticket_types);
  const available = getPurchasableTicketsCount(event.ticket_types);
  const ticketStates = (event.ticket_types ?? []).map((tt) => getTicketSaleState(tt));
  const hasUpcoming = ticketStates.some((s) => s.status === 'upcoming');
  const allExpired =
    ticketStates.length > 0 && ticketStates.every((s) => s.status === 'expired');

  return (
    <Link
      to={`/events/${event.slug}`}
      className="group flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs transition-all hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-md"
    >
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-slate-100">
        {poster ? (
          <img
            src={poster}
            alt={event.title}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center bg-slate-900/5 text-slate-400">
            <Calendar className="h-8 w-8" aria-hidden="true" />
            <span className="mt-1 text-xs font-medium">Poster Event</span>
          </div>
        )}

        {event.category && (
          <div className="absolute left-3 top-3">
            <Badge className="border-slate-200 bg-white/95 text-slate-800 shadow-xs backdrop-blur-xs">
              {event.category.name}
            </Badge>
          </div>
        )}

        <div className="absolute right-3 top-3">
          {available > 0 ? (
            <Badge variant="success" className="bg-emerald-50/95 shadow-xs">
              {available} tiket tersisa
            </Badge>
          ) : hasUpcoming ? (
            <Badge variant="info" className="bg-blue-50/95 shadow-xs">
              Segera Dibuka
            </Badge>
          ) : allExpired ? (
            <Badge variant="neutral" className="bg-slate-100/95 shadow-xs">
              Penjualan Berakhir
            </Badge>
          ) : (
            <Badge variant="danger" className="bg-red-50/95 shadow-xs">
              Habis
            </Badge>
          )}
        </div>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <div className="mb-2 flex items-center gap-1.5 text-xs font-medium text-indigo-700">
          <Calendar className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{formatDate(event.starts_at, 'EEEE, dd MMM yyyy • HH:mm')}</span>
        </div>

        <h3 className="line-clamp-2 text-base font-semibold text-slate-900 transition-colors group-hover:text-indigo-700">
          {event.title}
        </h3>

        <div className="mt-2 flex items-center gap-1.5 text-xs text-slate-500">
          <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
          <span className="truncate">
            {event.venue_name}, {event.city}
          </span>
        </div>

        <div className="mt-auto flex items-center justify-between border-t border-slate-100 pt-4">
          <div>
            <p className="text-[11px] uppercase tracking-wide text-slate-400">Mulai dari</p>
            <p className="text-sm font-bold text-slate-900">
              {lowestPrice !== null ? formatCurrency(lowestPrice) : 'Lihat detail'}
            </p>
          </div>
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-700 transition-transform group-hover:translate-x-0.5">
            <Ticket className="h-3.5 w-3.5" aria-hidden="true" />
            Lihat Tiket
          </span>
        </div>
      </div>
    </Link>
  );
}

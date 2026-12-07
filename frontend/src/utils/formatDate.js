import { clsx } from 'clsx';
import { format, isValid, parseISO } from 'date-fns';
import { id as idLocale } from 'date-fns/locale';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs) {
  return twMerge(clsx(inputs));
}

export function formatCurrency(amount) {
  if (amount === 0) return 'Gratis';
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(amount ?? 0);
}

export function formatRupiahNumber(amount) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(amount ?? 0);
}

export function formatDate(value, pattern = 'dd MMM yyyy') {
  if (!value) return '-';
  const parsed = parseISO(value);
  if (!isValid(parsed)) return '-';
  return format(parsed, pattern, { locale: idLocale });
}

export function formatDateTime(value) {
  return formatDate(value, 'dd MMM yyyy, HH:mm');
}

export function formatDateRange(start, end) {
  if (!start) return '-';
  const startDate = parseISO(start);
  if (!isValid(startDate)) return '-';
  if (!end) return format(startDate, 'dd MMM yyyy, HH:mm', { locale: idLocale });
  const endDate = parseISO(end);
  if (!isValid(endDate)) return format(startDate, 'dd MMM yyyy, HH:mm', { locale: idLocale });

  const sameDay = format(startDate, 'yyyy-MM-dd') === format(endDate, 'yyyy-MM-dd');
  if (sameDay) {
    return `${format(startDate, 'EEEE, dd MMM yyyy', { locale: idLocale })} • ${format(startDate, 'HH:mm')} - ${format(endDate, 'HH:mm')}`;
  }
  return `${format(startDate, 'dd MMM yyyy HH:mm', { locale: idLocale })} - ${format(endDate, 'dd MMM yyyy HH:mm', { locale: idLocale })}`;
}

export function toDateTimeLocalInput(iso) {
  if (!iso) return '';
  const d = parseISO(iso);
  if (!isValid(d)) return '';
  return format(d, "yyyy-MM-dd'T'HH:mm");
}

export function toApiDateTime(localDateTime) {
  if (!localDateTime) return '';
  const date = new Date(localDateTime);
  if (Number.isNaN(date.getTime())) return localDateTime;
  return format(date, 'yyyy-MM-dd HH:mm:ss');
}

function parseTimeMs(value) {
  if (!value) return null;
  const parsed = parseISO(value);
  if (isValid(parsed)) return parsed.getTime();
  const fallback = new Date(value).getTime();
  return Number.isNaN(fallback) ? null : fallback;
}

export function getTicketSaleState(ticketType, nowMs = Date.now()) {
  const available = Math.max(0, ticketType?.available ?? (ticketType?.quota ?? 0) - (ticketType?.sold ?? 0));
  const startMs = parseTimeMs(ticketType?.sales_starts_at);
  const endMs = parseTimeMs(ticketType?.sales_ends_at);
  const isBeforeSale = startMs !== null && nowMs < startMs;
  const isAfterSale = endMs !== null && nowMs > endMs;
  const isSoldOut = available <= 0;
  const isPurchasable = !isSoldOut && !isBeforeSale && !isAfterSale;

  let status = 'on_sale';
  if (isAfterSale) status = 'expired';
  else if (isSoldOut) status = 'sold_out';
  else if (isBeforeSale) status = 'upcoming';

  return {
    available,
    isSoldOut,
    isBeforeSale,
    isAfterSale,
    isPurchasable,
    status,
  };
}

export function formatTicketSalePeriod(salesStartsAt, salesEndsAt) {
  if (!salesStartsAt && !salesEndsAt) return null;
  if (salesStartsAt && salesEndsAt) {
    return `Berlaku: ${formatDateTime(salesStartsAt)} – ${formatDateTime(salesEndsAt)}`;
  }
  if (salesStartsAt) {
    return `Dibuka mulai: ${formatDateTime(salesStartsAt)}`;
  }
  return `Berlaku s.d.: ${formatDateTime(salesEndsAt)}`;
}

export function getLowestTicketPrice(ticketTypes, nowMs = Date.now()) {
  if (!ticketTypes || ticketTypes.length === 0) return null;
  const activeTypes = ticketTypes.filter((t) => getTicketSaleState(t, nowMs).isPurchasable);
  const pool = activeTypes.length > 0 ? activeTypes : ticketTypes;
  return Math.min(...pool.map((t) => t.price));
}

export function getTotalAvailableTickets(ticketTypes) {
  if (!ticketTypes || ticketTypes.length === 0) return 0;
  return ticketTypes.reduce((sum, t) => sum + Math.max(0, t.available ?? t.quota - t.sold), 0);
}

export function getPurchasableTicketsCount(ticketTypes, nowMs = Date.now()) {
  if (!ticketTypes || ticketTypes.length === 0) return 0;
  return ticketTypes.reduce((sum, t) => {
    const state = getTicketSaleState(t, nowMs);
    return state.isPurchasable ? sum + state.available : sum;
  }, 0);
}

export function isEventBookable(event, nowMs = Date.now()) {
  if (!event || event.status !== 'approved') return false;
  if (event.is_published === false) return false;
  const start = parseISO(event.starts_at);
  if (isValid(start) && start.getTime() <= nowMs) return false;
  return getPurchasableTicketsCount(event.ticket_types, nowMs) > 0;
}

export function getInitials(name) {
  if (!name) return 'U';
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}

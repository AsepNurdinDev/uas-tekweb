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

export function getLowestTicketPrice(ticketTypes) {
  if (!ticketTypes || ticketTypes.length === 0) return null;
  return Math.min(...ticketTypes.map((t) => t.price));
}

export function getTotalAvailableTickets(ticketTypes) {
  if (!ticketTypes || ticketTypes.length === 0) return 0;
  return ticketTypes.reduce((sum, t) => sum + Math.max(0, t.available ?? t.quota - t.sold), 0);
}

export function isEventBookable(event) {
  if (!event || event.status !== 'approved') return false;
  if (event.is_published === false) return false;
  const start = parseISO(event.starts_at);
  if (isValid(start) && start.getTime() <= Date.now()) return false;
  return getTotalAvailableTickets(event.ticket_types) > 0;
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

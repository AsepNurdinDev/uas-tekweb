import { type ClassValue, clsx } from 'clsx';
import { format, isValid, parseISO } from 'date-fns';
import { id as idLocale } from 'date-fns/locale';
import { twMerge } from 'tailwind-merge';
import { STORAGE_BASE_URL } from '@/lib/constants';
import type {
  EventItem,
  LaravelResourcePaginated,
  PaginatedResponse,
  TicketType,
} from '@/types/api';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatCurrency(amount: number): string {
  if (amount === 0) return 'Gratis';
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatRupiahNumber(amount: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatDate(value?: string | null, pattern = 'dd MMM yyyy'): string {
  if (!value) return '-';
  const parsed = parseISO(value);
  if (!isValid(parsed)) return '-';
  return format(parsed, pattern, { locale: idLocale });
}

export function formatDateTime(value?: string | null): string {
  return formatDate(value, 'dd MMM yyyy, HH:mm');
}

export function formatDateRange(start?: string | null, end?: string | null): string {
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

export function toDateTimeLocalInput(iso?: string | null): string {
  if (!iso) return '';
  const d = parseISO(iso);
  if (!isValid(d)) return '';
  return format(d, "yyyy-MM-dd'T'HH:mm");
}

export function toApiDateTime(localDateTime: string): string {
  if (!localDateTime) return '';
  const date = new Date(localDateTime);
  if (Number.isNaN(date.getTime())) return localDateTime;
  return format(date, 'yyyy-MM-dd HH:mm:ss');
}

export function resolveStorageUrl(pathOrUrl?: string | null): string | null {
  if (!pathOrUrl) return null;
  if (/^https?:\/\//i.test(pathOrUrl)) return pathOrUrl;
  const cleaned = pathOrUrl.replace(/^\/+/, '');
  if (cleaned.startsWith('storage/')) {
    return `${STORAGE_BASE_URL}/${cleaned}`;
  }
  return `${STORAGE_BASE_URL}/storage/${cleaned}`;
}

export function getLowestTicketPrice(ticketTypes?: TicketType[]): number | null {
  if (!ticketTypes || ticketTypes.length === 0) return null;
  return Math.min(...ticketTypes.map((t) => t.price));
}

export function getTotalAvailableTickets(ticketTypes?: TicketType[]): number {
  if (!ticketTypes || ticketTypes.length === 0) return 0;
  return ticketTypes.reduce((sum, t) => sum + Math.max(0, t.available ?? t.quota - t.sold), 0);
}

export function isEventBookable(event: EventItem): boolean {
  if (event.status !== 'approved') return false;
  if (event.is_published === false) return false;
  const start = parseISO(event.starts_at);
  if (isValid(start) && start.getTime() <= Date.now()) return false;
  return getTotalAvailableTickets(event.ticket_types) > 0;
}

export function normalizePaginatedResponse<T>(
  raw: LaravelResourcePaginated<T>,
): PaginatedResponse<T> {
  const data = Array.isArray(raw.data) ? raw.data : [];
  if (raw.meta) {
    return {
      data,
      meta: raw.meta,
    };
  }
  return {
    data,
    meta: {
      current_page: raw.current_page ?? 1,
      last_page: raw.last_page ?? 1,
      per_page: raw.per_page ?? data.length,
      total: raw.total ?? data.length,
      from: raw.from ?? (data.length > 0 ? 1 : null),
      to: raw.to ?? (data.length > 0 ? data.length : null),
    },
  };
}

export function getInitials(name?: string | null): string {
  if (!name) return 'U';
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}

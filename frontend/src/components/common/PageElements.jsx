import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  Badge,
  Button,
  Card,
  CardContent,
} from '@/components/common/ui';
import { APP_NAME, EVENT_STATUS_META, ORDER_STATUS_META } from '@/utils/api';
import { cn } from '@/utils/formatDate';

export function BrandLogo({ to = '/', inverted = false, subtitle, className }) {
  return (
    <Link to={to} className={cn('group inline-flex items-center gap-2.5', className)}>
      <span
        className={cn(
          'flex h-9 w-9 items-center justify-center rounded-lg shadow-xs transition-transform group-hover:scale-[1.02]',
          inverted ? 'bg-indigo-500 text-white' : 'bg-indigo-700 text-white',
        )}
      >
        <CalendarDays className="h-5 w-5" aria-hidden="true" />
      </span>
      <span className="flex flex-col leading-tight">
        <span
          className={cn(
            'text-base font-bold tracking-tight',
            inverted ? 'text-white' : 'text-slate-900',
          )}
        >
          {APP_NAME}
        </span>
        {subtitle && (
          <span
            className={cn(
              'text-[11px] font-medium',
              inverted ? 'text-slate-400' : 'text-slate-500',
            )}
          >
            {subtitle}
          </span>
        )}
      </span>
    </Link>
  );
}

export function PageHeader({ title, description, actions, breadcrumbs, className }) {
  return (
    <div className={cn('mb-6 space-y-2', className)}>
      {breadcrumbs}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">{title}</h1>
          {description && <p className="mt-1 text-sm text-slate-500">{description}</p>}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>
    </div>
  );
}

export function Breadcrumbs({ items }) {
  return (
    <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-slate-500">
      {items.map((item, idx) => {
        const isLast = idx === items.length - 1;
        return (
          <div key={`${item.label}-${idx}`} className="flex items-center gap-1.5">
            {idx > 0 && <ChevronRight className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />}
            {item.to && !isLast ? (
              <Link to={item.to} className="hover:text-indigo-700 hover:underline">
                {item.label}
              </Link>
            ) : (
              <span className={isLast ? 'font-medium text-slate-700' : undefined}>
                {item.label}
              </span>
            )}
          </div>
        );
      })}
    </nav>
  );
}

export function Pagination({ meta, onPageChange }) {
  if (!meta || meta.last_page <= 1) return null;

  const { current_page, last_page, total, from, to } = meta;
  const pages = [];
  const start = Math.max(1, current_page - 2);
  const end = Math.min(last_page, current_page + 2);
  for (let p = start; p <= end; p += 1) pages.push(p);

  return (
    <div className="flex flex-col items-center justify-between gap-3 border-t border-slate-200 pt-4 sm:flex-row">
      <p className="text-xs text-slate-500">
        Menampilkan <span className="font-medium text-slate-700">{from ?? 0}</span>–
        <span className="font-medium text-slate-700">{to ?? 0}</span> dari{' '}
        <span className="font-medium text-slate-700">{total}</span> data
      </p>
      <div className="flex items-center gap-1.5">
        <Button
          variant="outline"
          size="sm"
          disabled={current_page <= 1}
          onClick={() => onPageChange(current_page - 1)}
          aria-label="Halaman sebelumnya"
        >
          <ChevronLeft className="h-4 w-4" />
          <span className="hidden sm:inline">Sebelumnya</span>
        </Button>

        {pages.map((page) => (
          <Button
            key={page}
            variant={page === current_page ? 'default' : 'outline'}
            size="sm"
            onClick={() => onPageChange(page)}
            aria-current={page === current_page ? 'page' : undefined}
            className="min-w-8 px-2.5"
          >
            {page}
          </Button>
        ))}

        <Button
          variant="outline"
          size="sm"
          disabled={current_page >= last_page}
          onClick={() => onPageChange(current_page + 1)}
          aria-label="Halaman berikutnya"
        >
          <span className="hidden sm:inline">Berikutnya</span>
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}

const toneMap = {
  indigo: 'bg-indigo-50 text-indigo-700',
  emerald: 'bg-emerald-50 text-emerald-700',
  amber: 'bg-amber-50 text-amber-700',
  blue: 'bg-blue-50 text-blue-700',
  slate: 'bg-slate-100 text-slate-700',
};

export function StatCard({ title, value, subtitle, icon, tone = 'indigo' }) {
  return (
    <Card>
      <CardContent className="flex items-start justify-between p-5">
        <div className="space-y-1">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">{title}</p>
          <p className="text-2xl font-bold tracking-tight text-slate-900">{value}</p>
          {subtitle && <p className="text-xs text-slate-500">{subtitle}</p>}
        </div>
        <div className={cn('flex h-10 w-10 items-center justify-center rounded-lg', toneMap[tone])}>
          {icon}
        </div>
      </CardContent>
    </Card>
  );
}

export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel = 'Konfirmasi',
  cancelLabel = 'Batal',
  variant = 'default',
  isLoading = false,
  onConfirm,
}) {
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isLoading}>{cancelLabel}</AlertDialogCancel>
          <AlertDialogAction
            variant={variant}
            onClick={(e) => {
              e.preventDefault();
              onConfirm();
            }}
            disabled={isLoading}
          >
            {isLoading ? 'Memproses...' : confirmLabel}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

export function EventStatusBadge({ status }) {
  const meta = EVENT_STATUS_META[status] ?? { label: status, variant: 'neutral' };
  return <Badge variant={meta.variant}>{meta.label}</Badge>;
}

export function OrderStatusBadge({ status }) {
  const meta = ORDER_STATUS_META[status] ?? { label: status, variant: 'neutral' };
  return <Badge variant={meta.variant}>{meta.label}</Badge>;
}

export function TicketStatusBadge({ status }) {
  if (status === 'valid') return <Badge variant="success">Aktif / Valid</Badge>;
  if (status === 'used') return <Badge variant="info">Sudah Digunakan</Badge>;
  if (status === 'cancelled') return <Badge variant="danger">Dibatalkan</Badge>;
  return <Badge variant="neutral">{status}</Badge>;
}

const TICKET_SALE_STATUS_META = {
  on_sale: { label: 'Tersedia', variant: 'success' },
  upcoming: { label: 'Belum Dibuka', variant: 'info' },
  sold_out: { label: 'Kuota Habis', variant: 'danger' },
  expired: { label: 'Penjualan Berakhir', variant: 'neutral' },
};

export function TicketSaleStatusBadge({ status }) {
  const meta = TICKET_SALE_STATUS_META[status] ?? { label: status, variant: 'neutral' };
  return <Badge variant={meta.variant}>{meta.label}</Badge>;
}

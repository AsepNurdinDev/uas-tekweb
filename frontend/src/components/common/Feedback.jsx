import { Component } from 'react';
import {
  AlertOctagon,
  AlertTriangle,
  ArrowLeft,
  Inbox,
  Loader2,
  RefreshCw,
  SearchX,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button, Skeleton } from '@/components/common/ui';
import { Seo } from '@/components/common/Seo';
import { cn } from '@/utils/formatDate';

export function EmptyState({ icon, title, description, action, className }) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center',
        className,
      )}
    >
      <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-500">
        {icon ?? <Inbox className="h-6 w-6" aria-hidden="true" />}
      </div>
      <h3 className="text-base font-semibold text-slate-900">{title}</h3>
      {description && <p className="mt-1.5 max-w-md text-sm text-slate-500">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function ErrorState({
  title = 'Gagal memuat data',
  message = 'Terjadi kendala saat mengambil data dari server. Silakan coba lagi.',
  onRetry,
  className,
}) {
  return (
    <div
      role="alert"
      className={cn(
        'flex flex-col items-center justify-center rounded-xl border border-red-200 bg-red-50/50 px-6 py-10 text-center',
        className,
      )}
    >
      <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-red-100 text-red-600">
        <AlertTriangle className="h-6 w-6" aria-hidden="true" />
      </div>
      <h3 className="text-base font-semibold text-slate-900">{title}</h3>
      <p className="mt-1 max-w-md text-sm text-slate-600">{message}</p>
      {onRetry && (
        <Button variant="outline" size="sm" onClick={onRetry} className="mt-4">
          <RefreshCw className="h-4 w-4" aria-hidden="true" />
          Coba Lagi
        </Button>
      )}
    </div>
  );
}

export function PageLoader({ label = 'Memuat halaman...' }) {
  return (
    <div className="flex min-h-[50vh] flex-col items-center justify-center gap-3 p-8 text-slate-500">
      <Loader2 className="h-7 w-7 animate-spin text-indigo-700" aria-hidden="true" />
      <p className="text-sm font-medium">{label}</p>
    </div>
  );
}

export function CardGridSkeleton({ count = 6, className }) {
  return (
    <div className={cn('grid gap-6 sm:grid-cols-2 lg:grid-cols-3', className)}>
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs"
        >
          <Skeleton className="aspect-[16/10] w-full rounded-none" />
          <div className="space-y-3 p-5">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-5 w-4/5" />
            <Skeleton className="h-4 w-2/3" />
            <div className="flex items-center justify-between pt-2">
              <Skeleton className="h-5 w-24" />
              <Skeleton className="h-4 w-20" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export function TableSkeleton({ rows = 5, cols = 5 }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4">
      <div className="space-y-3">
        {Array.from({ length: rows }).map((_, rIdx) => (
          <div
            key={rIdx}
            className="grid gap-4"
            style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
          >
            {Array.from({ length: cols }).map((__, cIdx) => (
              <Skeleton key={cIdx} className="h-6 w-full" />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

export class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error, errorInfo) {
    if (import.meta.env.DEV) {
      console.error('Unhandled UI error:', error, errorInfo);
    }
  }

  handleReload = () => {
    this.setState({ hasError: false });
    window.location.href = '/';
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-red-100 text-red-600">
              <AlertOctagon className="h-6 w-6" />
            </div>
            <h1 className="text-lg font-semibold text-slate-900">Terjadi Kesalahan Tampilan</h1>
            <p className="mt-2 text-sm text-slate-600">
              Aplikasi mengalami gangguan tak terduga. Muat ulang halaman untuk melanjutkan.
            </p>
            <Button onClick={this.handleReload} className="mt-6">
              <RefreshCw className="h-4 w-4" />
              Muat Ulang Aplikasi
            </Button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export function NotFoundPage() {
  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center px-4 text-center">
      <Seo
        title="404 — Halaman Tidak Ditemukan"
        description="Halaman yang Anda cari tidak ditemukan."
        noIndex
      />
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-700">
        <SearchX className="h-7 w-7" />
      </div>
      <p className="text-sm font-semibold uppercase tracking-wider text-indigo-700">404</p>
      <h1 className="mt-1 text-3xl font-bold tracking-tight text-slate-900">
        Halaman Tidak Ditemukan
      </h1>
      <p className="mt-2 max-w-md text-sm text-slate-500">
        Halaman yang Anda tuju mungkin telah dipindahkan, dihapus, atau alamat URL tidak sesuai.
      </p>
      <div className="mt-6 flex gap-3">
        <Button asChild>
          <Link to="/">
            <ArrowLeft className="h-4 w-4" />
            Kembali ke Beranda
          </Link>
        </Button>
        <Button variant="outline" asChild>
          <Link to="/events">Daftar Event</Link>
        </Button>
      </div>
    </div>
  );
}

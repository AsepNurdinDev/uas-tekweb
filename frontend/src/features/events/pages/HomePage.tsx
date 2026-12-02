import { useState } from 'react';
import { ArrowRight, CalendarPlus, Search } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { EmptyState } from '@/components/feedback/EmptyState';
import { ErrorState } from '@/components/feedback/ErrorState';
import { CardGridSkeleton } from '@/components/feedback/LoadingState';
import { Pagination } from '@/components/shared/Pagination';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { usePublicCategories } from '@/features/categories/hooks/useCategories';
import { EventCard } from '@/features/events/components/EventCard';
import { usePublicEvents } from '@/features/events/hooks/useEvents';
import { cn } from '@/lib/utils';
import { useAuthStore } from '@/stores/authStore';

export default function HomePage() {
  const [searchInput, setSearchInput] = useState('');
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>('');
  const [page, setPage] = useState(1);
  const navigate = useNavigate();
  const { isAuthenticated, user } = useAuthStore();

  const categoriesQuery = usePublicCategories();
  const eventsQuery = usePublicEvents({
    category_id: selectedCategoryId || undefined,
    page,
  });

  const events = eventsQuery.data?.data ?? [];
  const categories = categoriesQuery.data ?? [];

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = searchInput.trim();
    const params = new URLSearchParams();
    if (trimmed) params.set('search', trimmed);
    if (selectedCategoryId) params.set('category_id', selectedCategoryId);
    const qs = params.toString();
    navigate(qs ? `/events?${qs}` : '/events');
  };

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
      {/* Compact Header & Search */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              Temukan Event Komunitas Terbaru
            </h1>
            <p className="mt-1.5 text-sm text-slate-500">
              Jelajahi berbagai konser, seminar, workshop, festival, dan kegiatan komunitas yang
              tersedia untuk dipesan tiketnya.
            </p>
          </div>

          <form onSubmit={handleSearchSubmit} className="flex w-full gap-2 lg:max-w-md">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <Input
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Cari nama event atau topik..."
                aria-label="Cari event"
                className="pl-9"
              />
            </div>
            <Button type="submit">Cari</Button>
          </form>
        </div>

        {/* Category Filter Pills */}
        {categories.length > 0 && (
          <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={() => {
                setSelectedCategoryId('');
                setPage(1);
              }}
              className={cn(
                'rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors',
                selectedCategoryId === ''
                  ? 'border-indigo-700 bg-indigo-700 text-white'
                  : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100',
              )}
            >
              Semua Event
            </button>
            {categories.map((cat) => {
              const active = selectedCategoryId === String(cat.id);
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => {
                    setSelectedCategoryId(String(cat.id));
                    setPage(1);
                  }}
                  className={cn(
                    'rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors',
                    active
                      ? 'border-indigo-700 bg-indigo-700 text-white'
                      : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100',
                  )}
                >
                  {cat.name}
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* Published Events Grid */}
      <section className="space-y-5">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Event Tersedia</h2>
            <p className="text-xs text-slate-500">
              Menampilkan event komunitas yang telah disetujui dan dipublikasikan.
            </p>
          </div>
          <Button variant="ghost" size="sm" asChild>
            <Link to="/events">
              Filter Lanjutan
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        </div>

        {eventsQuery.isLoading ? (
          <CardGridSkeleton count={6} />
        ) : eventsQuery.isError ? (
          <ErrorState message={eventsQuery.error.message} onRetry={() => eventsQuery.refetch()} />
        ) : events.length === 0 ? (
          <EmptyState
            title="Belum ada event dipublikasikan"
            description={
              selectedCategoryId
                ? 'Belum ada event untuk kategori ini. Coba pilih kategori lainnya.'
                : 'Saat ini belum ada event yang tayang. Ajukan event komunitas pertama Anda!'
            }
            action={
              selectedCategoryId ? (
                <Button
                  variant="outline"
                  onClick={() => {
                    setSelectedCategoryId('');
                    setPage(1);
                  }}
                >
                  Tampilkan Semua Event
                </Button>
              ) : user?.role !== 'admin' ? (
                <Button asChild>
                  <Link to={isAuthenticated ? '/dashboard/events/new' : '/login'}>
                    <CalendarPlus className="h-4 w-4" />
                    Buat Event
                  </Link>
                </Button>
              ) : undefined
            }
          />
        ) : (
          <>
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {events.map((event) => (
                <EventCard key={event.id} event={event} />
              ))}
            </div>
            <Pagination meta={eventsQuery.data?.meta} onPageChange={setPage} />
          </>
        )}
      </section>

      {/* Compact Community CTA for Non-Admin */}
      {user?.role !== 'admin' && (
        <section className="flex flex-col items-start justify-between gap-4 rounded-2xl bg-slate-900 p-6 text-white sm:flex-row sm:items-center sm:p-8">
          <div>
            <h2 className="text-lg font-bold">Ingin Mempublikasikan Event Komunitasmu?</h2>
            <p className="mt-1 text-sm text-slate-300">
              Ajukan informasi acara beserta kuota tiketnya untuk ditinjau dan ditampilkan di sini.
            </p>
          </div>
          <Button className="shrink-0 bg-indigo-600 text-white hover:bg-indigo-500" asChild>
            <Link to={isAuthenticated ? '/dashboard/events/new' : '/login'}>
              <CalendarPlus className="h-4 w-4" />
              Buat Event Sekarang
            </Link>
          </Button>
        </section>
      )}
    </div>
  );
}

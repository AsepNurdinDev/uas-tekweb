import { useMemo, useState } from 'react';
import { Calendar, Filter, MapPin, RotateCcw, Search } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { EmptyState } from '@/components/feedback/EmptyState';
import { ErrorState } from '@/components/feedback/ErrorState';
import { CardGridSkeleton } from '@/components/feedback/LoadingState';
import { PageHeader } from '@/components/shared/PageHeader';
import { Pagination } from '@/components/shared/Pagination';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { usePublicCategories } from '@/features/categories/hooks/useCategories';
import { EventCard } from '@/features/events/components/EventCard';
import { usePublicEvents } from '@/features/events/hooks/useEvents';
import { getLowestTicketPrice } from '@/lib/utils';

type SortOption = 'date_asc' | 'price_asc' | 'price_desc';

export default function EventsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [sortBy, setSortBy] = useState<SortOption>('date_asc');

  const search = searchParams.get('search') ?? '';
  const categoryId = searchParams.get('category_id') ?? '';
  const city = searchParams.get('city') ?? '';
  const date = searchParams.get('date') ?? '';
  const page = Number(searchParams.get('page') ?? '1') || 1;

  const [searchInput, setSearchInput] = useState(search);
  const [cityInput, setCityInput] = useState(city);

  const categoriesQuery = usePublicCategories();
  const eventsQuery = usePublicEvents({
    search: search || undefined,
    category_id: categoryId || undefined,
    city: city || undefined,
    date: date || undefined,
    page,
  });

  const updateParam = (updates: Record<string, string | null>) => {
    const next = new URLSearchParams(searchParams);
    Object.entries(updates).forEach(([key, value]) => {
      if (!value) {
        next.delete(key);
      } else {
        next.set(key, value);
      }
    });
    if (!('page' in updates)) {
      next.delete('page');
    }
    setSearchParams(next);
  };

  const handleFilterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateParam({
      search: searchInput.trim() || null,
      city: cityInput.trim() || null,
    });
  };

  const handleReset = () => {
    setSearchInput('');
    setCityInput('');
    setSortBy('date_asc');
    setSearchParams(new URLSearchParams());
  };

  const sortedEvents = useMemo(() => {
    const list = [...(eventsQuery.data?.data ?? [])];
    if (sortBy === 'price_asc') {
      list.sort(
        (a, b) =>
          (getLowestTicketPrice(a.ticket_types) ?? Number.MAX_SAFE_INTEGER) -
          (getLowestTicketPrice(b.ticket_types) ?? Number.MAX_SAFE_INTEGER),
      );
    } else if (sortBy === 'price_desc') {
      list.sort(
        (a, b) =>
          (getLowestTicketPrice(b.ticket_types) ?? -1) -
          (getLowestTicketPrice(a.ticket_types) ?? -1),
      );
    }
    return list;
  }, [eventsQuery.data?.data, sortBy]);

  const hasActiveFilters = Boolean(search || categoryId || city || date);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <PageHeader
        title="Jelajahi Event Komunitas"
        description="Temukan berbagai acara, workshop, dan seminar yang terbuka untuk umum."
      />

      {/* Filter Bar */}
      <form
        onSubmit={handleFilterSubmit}
        className="mb-8 rounded-xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5"
      >
        <div className="grid gap-3 md:grid-cols-12">
          <div className="relative md:col-span-4">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Cari judul atau topik event..."
              aria-label="Kata kunci pencarian"
              className="pl-9"
            />
          </div>

          <div className="md:col-span-3">
            <Select
              aria-label="Filter kategori"
              value={categoryId}
              onChange={(e) => updateParam({ category_id: e.target.value || null })}
            >
              <option value="">Semua Kategori</option>
              {(categoriesQuery.data ?? []).map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </Select>
          </div>

          <div className="relative md:col-span-2">
            <MapPin className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input
              value={cityInput}
              onChange={(e) => setCityInput(e.target.value)}
              placeholder="Kota..."
              aria-label="Filter kota"
              className="pl-9"
            />
          </div>

          <div className="relative md:col-span-3">
            <Calendar className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input
              type="date"
              value={date}
              onChange={(e) => updateParam({ date: e.target.value || null })}
              aria-label="Filter tanggal"
              className="pl-9"
            />
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3">
          <div className="flex items-center gap-2">
            <Filter className="h-4 w-4 text-slate-400" />
            <span className="text-xs font-medium text-slate-500">Urutkan:</span>
            <Select
              aria-label="Urutkan event"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              className="h-8 w-44 text-xs"
            >
              <option value="date_asc">Tanggal Terdekat</option>
              <option value="price_asc">Harga Terendah</option>
              <option value="price_desc">Harga Tertinggi</option>
            </Select>
          </div>

          <div className="flex items-center gap-2">
            {hasActiveFilters && (
              <Button type="button" variant="ghost" size="sm" onClick={handleReset}>
                <RotateCcw className="h-3.5 w-3.5" />
                Reset Filter
              </Button>
            )}
            <Button type="submit" size="sm">
              Terapkan Filter
            </Button>
          </div>
        </div>
      </form>

      {/* Results */}
      {eventsQuery.isLoading ? (
        <CardGridSkeleton count={6} />
      ) : eventsQuery.isError ? (
        <ErrorState message={eventsQuery.error.message} onRetry={() => eventsQuery.refetch()} />
      ) : sortedEvents.length === 0 ? (
        <EmptyState
          title="Event tidak ditemukan"
          description="Tidak ada event yang sesuai dengan kriteria pencarian Anda. Coba ubah atau reset filter."
          action={
            hasActiveFilters ? (
              <Button variant="outline" onClick={handleReset}>
                Reset Semua Filter
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="space-y-8">
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {sortedEvents.map((event) => (
              <EventCard key={event.id} event={event} />
            ))}
          </div>

          <Pagination
            meta={eventsQuery.data?.meta}
            onPageChange={(nextPage) => updateParam({ page: String(nextPage) })}
          />
        </div>
      )}
    </div>
  );
}

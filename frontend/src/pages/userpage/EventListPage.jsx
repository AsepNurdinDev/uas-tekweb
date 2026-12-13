import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Calendar, Filter, MapPin, RotateCcw, Search } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { CardGridSkeleton, EmptyState, ErrorState } from '@/components/common/Feedback';
import { PageHeader, Pagination } from '@/components/common/PageElements';
import { Seo } from '@/components/common/Seo';
import { Button, Input, Select } from '@/components/common/ui';
import { EventCard } from '@/components/event/EventCard';
import { categoryApi, eventApi, QUERY_KEYS } from '@/utils/api';
import { getLowestTicketPrice } from '@/utils/formatDate';

export default function EventListPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [sortBy, setSortBy] = useState('date_asc');

  const search = searchParams.get('search') ?? '';
  const categoryId = searchParams.get('category_id') ?? '';
  const city = searchParams.get('city') ?? '';
  const date = searchParams.get('date') ?? '';
  const page = Number(searchParams.get('page') ?? '1') || 1;

  const [searchInput, setSearchInput] = useState(search);
  const [cityInput, setCityInput] = useState(city);

  const categoriesQuery = useQuery({
    queryKey: QUERY_KEYS.categories,
    queryFn: () => categoryApi.getPublicCategories(),
    staleTime: 10 * 60 * 1000,
  });

  const queryParams = {
    search: search || undefined,
    category_id: categoryId || undefined,
    city: city || undefined,
    date: date || undefined,
    page,
  };

  const eventsQuery = useQuery({
    queryKey: QUERY_KEYS.publicEvents(queryParams),
    queryFn: ({ signal }) => eventApi.getPublicEvents(queryParams, signal),
    placeholderData: (prev) => prev,
  });

  const updateParam = (updates) => {
    const next = new URLSearchParams(searchParams);
    Object.entries(updates).forEach(([key, value]) => {
      if (!value) next.delete(key);
      else next.set(key, value);
    });
    if (!('page' in updates)) next.delete('page');
    setSearchParams(next);
  };

  const handleFilterSubmit = (e) => {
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

  const selectedCategoryName = useMemo(() => {
    const found = (categoriesQuery.data ?? []).find((c) => String(c.id) === String(categoryId));
    return found?.name ?? '';
  }, [categoriesQuery.data, categoryId]);

  const seoTitle = useMemo(() => {
    const parts = [];
    if (search) parts.push(`Pencarian "${search}"`);
    else if (selectedCategoryName) parts.push(`Event ${selectedCategoryName}`);
    else parts.push('Daftar Event Komunitas');
    if (city) parts.push(`di ${city}`);
    return parts.join(' ');
  }, [search, selectedCategoryName, city]);

  const seoDescription = useMemo(() => {
    const details = [];
    if (selectedCategoryName) details.push(`kategori ${selectedCategoryName}`);
    if (city) details.push(`kota ${city}`);
    if (search) details.push(`kata kunci "${search}"`);
    if (details.length === 0) {
      return 'Jelajahi katalog lengkap event komunitas terbaru berdasarkan kategori, kota, tanggal, dan harga tiket.';
    }
    return `Temukan daftar event komunitas terbaru untuk ${details.join(', ')} dan pesan tiketnya secara online di Community Event.`;
  }, [search, selectedCategoryName, city]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <Seo title={seoTitle} description={seoDescription} canonicalPath="/events" />
      <PageHeader
        title="Daftar Event Komunitas"
        description="Cari dan filter acara berdasarkan kategori, kota, atau tanggal pelaksanaan."
      />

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
              onChange={(e) => setSortBy(e.target.value)}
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

      {eventsQuery.isLoading ? (
        <CardGridSkeleton count={6} />
      ) : eventsQuery.isError ? (
        <ErrorState message={eventsQuery.error.message} onRetry={() => eventsQuery.refetch()} />
      ) : sortedEvents.length === 0 ? (
        <EmptyState
          title="Event tidak ditemukan"
          description="Tidak ada event yang sesuai dengan kriteria pencarian Anda."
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

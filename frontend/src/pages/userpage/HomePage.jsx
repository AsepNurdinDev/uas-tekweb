import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight, CalendarPlus, Search } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { AiChatWidget } from '@/components/common/AiChatWidget';
import { CardGridSkeleton, EmptyState, ErrorState } from '@/components/common/Feedback';
import { Pagination } from '@/components/common/PageElements';
import { Seo } from '@/components/common/Seo';
import { Button, Input } from '@/components/common/ui';
import { EventCard } from '@/components/event/EventCard';
import { aiApi, categoryApi, eventApi, QUERY_KEYS } from '@/utils/api';
import { useAuth } from '@/utils/auth';
import { cn } from '@/utils/formatDate';

export default function HomePage() {
  const [searchInput, setSearchInput] = useState('');
  const [selectedCategoryId, setSelectedCategoryId] = useState('');
  const [page, setPage] = useState(1);
  const navigate = useNavigate();
  const { isAuthenticated, user } = useAuth();

  const categoriesQuery = useQuery({
    queryKey: QUERY_KEYS.categories,
    queryFn: () => categoryApi.getPublicCategories(),
    staleTime: 10 * 60 * 1000,
  });

  const params = {
    category_id: selectedCategoryId || undefined,
    page,
  };

  const eventsQuery = useQuery({
    queryKey: QUERY_KEYS.publicEvents(params),
    queryFn: ({ signal }) => eventApi.getPublicEvents(params, signal),
    placeholderData: (prev) => prev,
  });

  const events = eventsQuery.data?.data ?? [];
  const categories = categoriesQuery.data ?? [];
  const activeCategory = categories.find((cat) => String(cat.id) === String(selectedCategoryId));

  const websiteJsonLd = useMemo(
    () => ({
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      name: 'Community Event',
      url: window.location.origin,
      potentialAction: {
        '@type': 'SearchAction',
        target: `${window.location.origin}/events?search={search_term_string}`,
        'query-input': 'required name=search_term_string',
      },
    }),
    [],
  );

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const trimmed = searchInput.trim();
    const qs = new URLSearchParams();
    if (trimmed) qs.set('search', trimmed);
    if (selectedCategoryId) qs.set('category_id', selectedCategoryId);
    const queryStr = qs.toString();
    navigate(queryStr ? `/events?${queryStr}` : '/events');
  };

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
      <Seo
        title={activeCategory ? `Event ${activeCategory.name} Terbaru` : undefined}
        description={
          activeCategory
            ? `Jelajahi dan pesan tiket event ${activeCategory.name} terbaru dari berbagai komunitas di Community Event.`
            : 'Temukan, bagikan, dan pesan tiket berbagai event komunitas seperti konser, seminar, workshop, dan festival di Community Event.'
        }
        canonicalPath="/"
        jsonLd={websiteJsonLd}
      />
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
          <ErrorState
            message={eventsQuery.error.message}
            onRetry={() => eventsQuery.refetch()}
          />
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
                  <Link to={isAuthenticated ? '/user/create-event' : '/login'}>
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

      {user?.role !== 'admin' && (
        <section className="flex flex-col items-start justify-between gap-4 rounded-2xl bg-slate-900 p-6 text-white sm:flex-row sm:items-center sm:p-8">
          <div>
            <h2 className="text-lg font-bold">Ingin Mempublikasikan Event Komunitasmu?</h2>
            <p className="mt-1 text-sm text-slate-300">
              Ajukan informasi acara beserta kuota tiketnya untuk ditinjau dan ditampilkan di sini.
            </p>
          </div>
          <Button className="shrink-0 bg-indigo-600 text-white hover:bg-indigo-500" asChild>
            <Link to={isAuthenticated ? '/user/create-event' : '/login'}>
              <CalendarPlus className="h-4 w-4" />
              Buat Event Sekarang
            </Link>
          </Button>
        </section>
      )}

      <AiChatWidget
        onSendMessage={async (message, history) => {
          const res = await aiApi.chat({ message, history });
          return res.reply;
        }}
      />
    </div>
  );
}

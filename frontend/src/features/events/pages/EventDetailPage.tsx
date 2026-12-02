import { ArrowLeft, Building2, Calendar, MapPin, Phone, User } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { ErrorState } from '@/components/feedback/ErrorState';
import { PageLoader } from '@/components/feedback/LoadingState';
import { Breadcrumbs } from '@/components/shared/Breadcrumbs';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { TicketBookingPanel } from '@/features/events/components/TicketBookingPanel';
import { usePublicEventDetail } from '@/features/events/hooks/useEvents';
import { formatDateRange, resolveStorageUrl } from '@/lib/utils';

export default function EventDetailPage() {
  const { slug = '' } = useParams();
  const eventQuery = usePublicEventDetail(slug);

  if (eventQuery.isLoading) {
    return <PageLoader label="Memuat detail event..." />;
  }

  if (eventQuery.isError || !eventQuery.data) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
        <ErrorState
          title="Event tidak ditemukan"
          message={
            eventQuery.error?.message ||
            'Event yang Anda cari mungkin belum dipublikasikan atau telah dihapus.'
          }
          onRetry={() => eventQuery.refetch()}
        />
        <div className="mt-6 text-center">
          <Button variant="outline" asChild>
            <Link to="/events">
              <ArrowLeft className="h-4 w-4" />
              Kembali ke Daftar Event
            </Link>
          </Button>
        </div>
      </div>
    );
  }

  const event = eventQuery.data;
  const poster = resolveStorageUrl(event.poster_url ?? event.poster_path);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <Breadcrumbs
          items={[
            { label: 'Beranda', to: '/' },
            { label: 'Event', to: '/events' },
            { label: event.title },
          ]}
        />
        <Button variant="ghost" size="sm" asChild>
          <Link to="/events">
            <ArrowLeft className="h-4 w-4" />
            Kembali
          </Link>
        </Button>
      </div>

      <div className="grid gap-8 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-8">
          {/* Poster */}
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 shadow-xs">
            {poster ? (
              <img src={poster} alt={event.title} className="max-h-[460px] w-full object-cover" />
            ) : (
              <div className="flex h-72 w-full flex-col items-center justify-center text-slate-400">
                <Calendar className="h-12 w-12" />
                <span className="mt-2 text-sm">Tidak ada poster event</span>
              </div>
            )}
          </div>

          {/* Header & Meta */}
          <Card>
            <CardContent className="space-y-6 p-6 sm:p-8">
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  {event.category && <Badge>{event.category.name}</Badge>}
                  <Badge variant="outline">{event.city}</Badge>
                </div>
                <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                  {event.title}
                </h1>
              </div>

              <div className="grid gap-4 rounded-xl border border-slate-200 bg-slate-50/70 p-4 sm:grid-cols-2">
                <div className="flex items-start gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-700">
                    <Calendar className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-xs font-medium text-slate-500">Tanggal & Waktu</p>
                    <p className="mt-0.5 text-sm font-semibold text-slate-900">
                      {formatDateRange(event.starts_at, event.ends_at)}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-700">
                    <MapPin className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-xs font-medium text-slate-500">Lokasi Acara</p>
                    <p className="mt-0.5 text-sm font-semibold text-slate-900">
                      {event.venue_name}
                    </p>
                    <p className="text-xs text-slate-600">
                      {event.address}, {event.city}
                    </p>
                  </div>
                </div>
              </div>

              <div>
                <h2 className="text-base font-semibold text-slate-900">Deskripsi Event</h2>
                <div className="mt-3 whitespace-pre-line text-sm leading-relaxed text-slate-600">
                  {event.description}
                </div>
              </div>

              <div className="border-t border-slate-100 pt-5">
                <h2 className="text-base font-semibold text-slate-900">Penyelenggara</h2>
                <div className="mt-3 flex flex-wrap gap-4 text-sm text-slate-600">
                  <span className="inline-flex items-center gap-2">
                    <Building2 className="h-4 w-4 text-slate-400" />
                    <strong className="font-medium text-slate-900">{event.organizer_name}</strong>
                  </span>
                  {event.organizer_contact && (
                    <span className="inline-flex items-center gap-2">
                      <Phone className="h-4 w-4 text-slate-400" />
                      {event.organizer_contact}
                    </span>
                  )}
                  {event.user?.name && (
                    <span className="inline-flex items-center gap-2">
                      <User className="h-4 w-4 text-slate-400" />
                      Diajukan oleh {event.user.name}
                    </span>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Ticket Booking Column */}
        <div className="lg:col-span-4">
          <TicketBookingPanel event={event} />
        </div>
      </div>
    </div>
  );
}

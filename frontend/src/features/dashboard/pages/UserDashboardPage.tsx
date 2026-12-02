import {
  ArrowRight,
  CalendarCheck,
  CalendarClock,
  CheckCircle2,
  ReceiptText,
  Ticket,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { EmptyState } from '@/components/feedback/EmptyState';
import { ErrorState } from '@/components/feedback/ErrorState';
import { PageHeader } from '@/components/shared/PageHeader';
import { StatCard } from '@/components/shared/StatCard';
import { EventStatusBadge, OrderStatusBadge } from '@/components/shared/StatusBadge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { useMyEvents } from '@/features/events/hooks/useEvents';
import { useMyOrders } from '@/features/orders/hooks/useOrders';
import { useMyTickets } from '@/features/tickets/hooks/useTickets';
import { formatCurrency, formatDate } from '@/lib/utils';
import { useAuthStore } from '@/stores/authStore';

export default function UserDashboardPage() {
  const user = useAuthStore((s) => s.user);
  const myEventsQuery = useMyEvents(1);
  const myOrdersQuery = useMyOrders(1);
  const myTicketsQuery = useMyTickets(1);

  const isLoading = myEventsQuery.isLoading || myOrdersQuery.isLoading || myTicketsQuery.isLoading;
  const hasError = myEventsQuery.isError || myOrdersQuery.isError || myTicketsQuery.isError;

  const events = myEventsQuery.data?.data ?? [];
  const orders = myOrdersQuery.data?.data ?? [];

  const totalSubmittedEvents = myEventsQuery.data?.meta.total ?? 0;
  const pendingEvents = events.filter((e) => e.status === 'pending').length;
  const approvedEvents = events.filter((e) => e.status === 'approved').length;
  const totalOrders = myOrdersQuery.data?.meta.total ?? 0;
  const totalTickets = myTicketsQuery.data?.meta.total ?? 0;

  return (
    <div className="space-y-8">
      <PageHeader
        title={`Selamat datang, ${user?.name ?? 'Anggota'}`}
        description="Ringkasan pengajuan event komunitas, pesanan tiket, dan tiket digital Anda."
      />

      {hasError && (
        <ErrorState
          message="Sebagian data ringkasan gagal dimuat dari server."
          onRetry={() => {
            myEventsQuery.refetch();
            myOrdersQuery.refetch();
            myTicketsQuery.refetch();
          }}
        />
      )}

      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {Array.from({ length: 5 }).map((_, idx) => (
            <Skeleton key={idx} className="h-28 rounded-xl" />
          ))}
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <StatCard
            title="Event Diajukan"
            value={totalSubmittedEvents}
            icon={<CalendarCheck className="h-5 w-5" />}
            tone="indigo"
          />
          <StatCard
            title="Menunggu Review"
            value={pendingEvents}
            subtitle="Pada halaman terbaru"
            icon={<CalendarClock className="h-5 w-5" />}
            tone="amber"
          />
          <StatCard
            title="Event Disetujui"
            value={approvedEvents}
            subtitle="Pada halaman terbaru"
            icon={<CheckCircle2 className="h-5 w-5" />}
            tone="emerald"
          />
          <StatCard
            title="Total Pesanan"
            value={totalOrders}
            icon={<ReceiptText className="h-5 w-5" />}
            tone="blue"
          />
          <StatCard
            title="Tiket Terbit"
            value={totalTickets}
            icon={<Ticket className="h-5 w-5" />}
            tone="emerald"
          />
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Recent Submissions */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0">
            <div>
              <CardTitle>Pengajuan Event Terbaru</CardTitle>
              <CardDescription>Status moderasi event yang Anda ajukan.</CardDescription>
            </div>
            <Button variant="ghost" size="sm" asChild>
              <Link to="/dashboard/events">
                Semua
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          </CardHeader>
          <CardContent>
            {myEventsQuery.isLoading ? (
              <div className="space-y-3">
                <Skeleton className="h-14 w-full" />
                <Skeleton className="h-14 w-full" />
              </div>
            ) : events.length === 0 ? (
              <EmptyState
                className="py-8"
                title="Belum ada pengajuan event"
                description="Mulai ajukan event komunitas pertama Anda."
                action={
                  <Button size="sm" asChild>
                    <Link to="/dashboard/events/new">Ajukan Event</Link>
                  </Button>
                }
              />
            ) : (
              <div className="divide-y divide-slate-100">
                {events.slice(0, 5).map((ev) => (
                  <div
                    key={ev.id}
                    className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-slate-900">{ev.title}</p>
                      <p className="text-xs text-slate-500">
                        {formatDate(ev.starts_at)} • {ev.city}
                      </p>
                    </div>
                    <EventStatusBadge status={ev.status} />
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Recent Orders */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0">
            <div>
              <CardTitle>Pesanan Tiket Terbaru</CardTitle>
              <CardDescription>Pantau status pembayaran dan penerbitan tiket.</CardDescription>
            </div>
            <Button variant="ghost" size="sm" asChild>
              <Link to="/dashboard/orders">
                Semua
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          </CardHeader>
          <CardContent>
            {myOrdersQuery.isLoading ? (
              <div className="space-y-3">
                <Skeleton className="h-14 w-full" />
                <Skeleton className="h-14 w-full" />
              </div>
            ) : orders.length === 0 ? (
              <EmptyState
                className="py-8"
                title="Belum ada pesanan tiket"
                description="Jelajahi katalog event untuk memesan tiket pertama Anda."
                action={
                  <Button size="sm" variant="outline" asChild>
                    <Link to="/events">Jelajahi Event</Link>
                  </Button>
                }
              />
            ) : (
              <div className="divide-y divide-slate-100">
                {orders.slice(0, 5).map((order) => (
                  <Link
                    key={order.id}
                    to={`/dashboard/orders/${order.id}`}
                    className="flex items-center justify-between gap-3 py-3 transition-colors hover:bg-slate-50 first:pt-0 last:pb-0 -mx-2 px-2 rounded-lg"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-slate-900">
                        {order.event?.title ?? order.order_code}
                      </p>
                      <p className="text-xs text-slate-500">
                        {order.order_code} • {formatCurrency(order.total_amount)}
                      </p>
                    </div>
                    <OrderStatusBadge status={order.status} />
                  </Link>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

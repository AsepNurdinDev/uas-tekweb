import { useQuery } from '@tanstack/react-query';
import {
  ArrowRight,
  Banknote,
  CalendarCheck,
  CalendarClock,
  CalendarDays,
  CheckCircle2,
  Clock,
  ReceiptText,
  Users,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { AdminCharts } from '@/components/admin/AdminCharts';
import { ErrorState } from '@/components/common/Feedback';
import { PageHeader, StatCard } from '@/components/common/PageElements';
import { Button, Card, CardContent, Skeleton } from '@/components/common/ui';
import { adminApi, QUERY_KEYS } from '@/utils/api';
import { formatRupiahNumber } from '@/utils/formatDate';

export default function DashboardPage() {
  const dashboardQuery = useQuery({
    queryKey: QUERY_KEYS.adminDashboard,
    queryFn: () => adminApi.getDashboard(),
    staleTime: 30 * 1000,
  });

  if (dashboardQuery.isError) {
    return (
      <ErrorState
        message={dashboardQuery.error.message}
        onRetry={() => dashboardQuery.refetch()}
      />
    );
  }

  const stats = dashboardQuery.data;

  return (
    <div className="space-y-8">
      <PageHeader
        title="Dashboard Admin"
        description="Ringkasan real-time seluruh event, moderasi pengajuan, pengguna, dan verifikasi pembayaran."
        actions={
          <>
            <Button variant="outline" asChild>
              <Link to="/admin/approvals">Moderasi Event</Link>
            </Button>
            <Button asChild>
              <Link to="/admin/payments">Verifikasi Pembayaran</Link>
            </Button>
          </>
        }
      />

      {dashboardQuery.isLoading || !stats ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 8 }).map((_, idx) => (
            <Skeleton key={idx} className="h-28 rounded-xl" />
          ))}
        </div>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard
              title="Total Pengguna (User)"
              value={stats.total_users}
              icon={<Users className="h-5 w-5" />}
              tone="indigo"
            />
            <StatCard
              title="Total Event"
              value={stats.total_events}
              subtitle={`${stats.published_events} terpublikasi`}
              icon={<CalendarDays className="h-5 w-5" />}
              tone="blue"
            />
            <StatCard
              title="Pengajuan Pending"
              value={stats.pending_event_submissions}
              subtitle="Menunggu moderasi"
              icon={<CalendarClock className="h-5 w-5" />}
              tone="amber"
            />
            <StatCard
              title="Event Terpublikasi"
              value={stats.published_events}
              icon={<CalendarCheck className="h-5 w-5" />}
              tone="emerald"
            />
            <StatCard
              title="Total Pesanan"
              value={stats.total_orders}
              icon={<ReceiptText className="h-5 w-5" />}
              tone="slate"
            />
            <StatCard
              title="Perlu Verifikasi Bayar"
              value={stats.pending_verification_orders}
              subtitle={`${stats.pending_payment_orders} belum upload bukti`}
              icon={<Clock className="h-5 w-5" />}
              tone="amber"
            />
            <StatCard
              title="Pembayaran Lunas"
              value={stats.paid_orders}
              icon={<CheckCircle2 className="h-5 w-5" />}
              tone="emerald"
            />
            <StatCard
              title="Total Pendapatan"
              value={formatRupiahNumber(stats.paid_revenue)}
              icon={<Banknote className="h-5 w-5" />}
              tone="indigo"
            />
          </div>

          {(stats.pending_event_submissions > 0 || stats.pending_verification_orders > 0) && (
            <div className="grid gap-4 md:grid-cols-2">
              {stats.pending_event_submissions > 0 && (
                <Card className="border-amber-200 bg-amber-50/50">
                  <CardContent className="flex items-center justify-between gap-4 p-5">
                    <div>
                      <p className="text-sm font-semibold text-amber-900">
                        {stats.pending_event_submissions} Pengajuan Event Menunggu Review
                      </p>
                      <p className="text-xs text-amber-800">
                        Tinjau pengajuan komunitas untuk menyetujui atau menolak publikasi.
                      </p>
                    </div>
                    <Button size="sm" variant="outline" asChild>
                      <Link to="/admin/approvals">
                        Tinjau
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </Button>
                  </CardContent>
                </Card>
              )}

              {stats.pending_verification_orders > 0 && (
                <Card className="border-blue-200 bg-blue-50/50">
                  <CardContent className="flex items-center justify-between gap-4 p-5">
                    <div>
                      <p className="text-sm font-semibold text-blue-900">
                        {stats.pending_verification_orders} Bukti Pembayaran Perlu Diverifikasi
                      </p>
                      <p className="text-xs text-blue-800">
                        Konfirmasi transfer manual agar tiket digital segera diterbitkan.
                      </p>
                    </div>
                    <Button size="sm" asChild>
                      <Link to="/admin/payments">
                        Verifikasi
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </Button>
                  </CardContent>
                </Card>
              )}
            </div>
          )}

          <AdminCharts stats={stats} />
        </>
      )}
    </div>
  );
}

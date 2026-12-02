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
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ErrorState } from '@/components/feedback/ErrorState';
import { PageHeader } from '@/components/shared/PageHeader';
import { StatCard } from '@/components/shared/StatCard';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { useAdminDashboard } from '@/features/admin/hooks/useAdmin';
import { formatRupiahNumber } from '@/lib/utils';

export default function AdminDashboardPage() {
  const dashboardQuery = useAdminDashboard();

  if (dashboardQuery.isError) {
    return (
      <ErrorState message={dashboardQuery.error.message} onRetry={() => dashboardQuery.refetch()} />
    );
  }

  const stats = dashboardQuery.data;

  const orderChartData = stats
    ? [
        { name: 'Menunggu Bayar', value: stats.pending_payment_orders, color: '#d97706' },
        { name: 'Perlu Verifikasi', value: stats.pending_verification_orders, color: '#2563eb' },
        { name: 'Terverifikasi / Lunas', value: stats.paid_orders, color: '#059669' },
        {
          name: 'Lainnya',
          value: Math.max(
            0,
            stats.total_orders -
              stats.pending_payment_orders -
              stats.pending_verification_orders -
              stats.paid_orders,
          ),
          color: '#94a3b8',
        },
      ]
    : [];

  const eventChartData = stats
    ? [
        { name: 'Terpublikasi', total: stats.published_events },
        { name: 'Menunggu Moderasi', total: stats.pending_event_submissions },
        {
          name: 'Status Lainnya',
          total: Math.max(
            0,
            stats.total_events - stats.published_events - stats.pending_event_submissions,
          ),
        },
      ]
    : [];

  return (
    <div className="space-y-8">
      <PageHeader
        title="Admin Dashboard"
        description="Ringkasan real-time seluruh aktivitas komunitas, moderasi event, dan verifikasi pembayaran."
        actions={
          <>
            <Button variant="outline" asChild>
              <Link to="/admin/submissions">Moderasi Event</Link>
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
              title="Pembayaran Terkonfirmasi"
              value={stats.paid_orders}
              icon={<CheckCircle2 className="h-5 w-5" />}
              tone="emerald"
            />
            <StatCard
              title="Total Pendapatan Lunas"
              value={formatRupiahNumber(stats.paid_revenue)}
              icon={<Banknote className="h-5 w-5" />}
              tone="indigo"
            />
          </div>

          {/* Action Priority Banner */}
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
                      <Link to="/admin/submissions">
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

          {/* Charts */}
          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Distribusi Status Event</CardTitle>
                <CardDescription>
                  Perbandingan event terpublikasi, pending moderasi, dan status lainnya.
                </CardDescription>
              </CardHeader>
              <CardContent className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={eventChartData}
                    margin={{ top: 10, right: 16, left: -12, bottom: 0 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#475569' }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#475569' }} />
                    <Tooltip />
                    <Bar dataKey="total" name="Jumlah Event" fill="#4338ca" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Ringkasan Status Pesanan</CardTitle>
                <CardDescription>
                  Proporsi pesanan berdasarkan tahapan pembayaran saat ini.
                </CardDescription>
              </CardHeader>
              <CardContent className="h-72">
                {stats.total_orders === 0 ? (
                  <div className="flex h-full items-center justify-center text-sm text-slate-400">
                    Belum ada data pesanan untuk ditampilkan.
                  </div>
                ) : (
                  <div className="grid h-full grid-cols-1 items-center gap-4 sm:grid-cols-2">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={orderChartData.filter((d) => d.value > 0)}
                          dataKey="value"
                          nameKey="name"
                          cx="50%"
                          cy="50%"
                          innerRadius={48}
                          outerRadius={80}
                          paddingAngle={3}
                        >
                          {orderChartData
                            .filter((d) => d.value > 0)
                            .map((entry) => (
                              <Cell key={entry.name} fill={entry.color} />
                            ))}
                        </Pie>
                        <Tooltip />
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="space-y-2.5">
                      {orderChartData.map((entry) => (
                        <div key={entry.name} className="flex items-center justify-between text-xs">
                          <span className="flex items-center gap-2 text-slate-600">
                            <span
                              className="h-2.5 w-2.5 rounded-full"
                              style={{ backgroundColor: entry.color }}
                            />
                            {entry.name}
                          </span>
                          <span className="font-semibold text-slate-900">{entry.value}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </>
      )}
    </div>
  );
}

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
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/common/ui';

export function AdminCharts({ stats }) {
  const orderChartData = [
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
  ];

  const eventChartData = [
    { name: 'Terpublikasi', total: stats.published_events },
    { name: 'Menunggu Moderasi', total: stats.pending_event_submissions },
    {
      name: 'Status Lainnya',
      total: Math.max(
        0,
        stats.total_events - stats.published_events - stats.pending_event_submissions,
      ),
    },
  ];

  return (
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
            <BarChart data={eventChartData} margin={{ top: 10, right: 16, left: -12, bottom: 0 }}>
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
  );
}

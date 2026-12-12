import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  CheckCircle2,
  CreditCard,
  RefreshCw,
  Ticket,
  XCircle,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { ErrorState, PageLoader } from '@/components/common/Feedback';
import {
  Breadcrumbs,
  ConfirmDialog,
  OrderStatusBadge,
  PageHeader,
  TicketStatusBadge,
} from '@/components/common/PageElements';
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/common/ui';
import {
  ApiError,
  formatPaymentMethod,
  orderApi,
  ORDER_STATUS_META,
  QUERY_KEYS,
} from '@/utils/api';
import { formatCurrency, formatDateTime } from '@/utils/formatDate';

export function BookingDetailView({ orderId }) {
  const [cancelOpen, setCancelOpen] = useState(false);
  const queryClient = useQueryClient();

  const orderQuery = useQuery({
    queryKey: QUERY_KEYS.myOrderDetail(orderId),
    queryFn: () => orderApi.getMyOrderById(orderId),
    enabled: Boolean(orderId),
  });

  const cancelMutation = useMutation({
    mutationFn: (id) => orderApi.cancelMyOrder(id),
    onSuccess: (res) => {
      toast.success(res.message || 'Pesanan dibatalkan.');
      queryClient.invalidateQueries({ queryKey: ['orders', 'my'] });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.myOrderDetail(orderId) });
      setCancelOpen(false);
    },
    onError: (err) => {
      toast.error(err instanceof ApiError ? err.message : 'Gagal membatalkan pesanan.');
    },
  });

  const paymentMutation = useMutation({
    mutationFn: (id) => orderApi.createPayment(id),
    onSuccess: (res) => {
      if (res.payment?.redirect_url) {
        window.location.assign(res.payment.redirect_url);
      } else {
        toast.error('Link pembayaran Midtrans tidak tersedia.');
      }
    },
    onError: (err) => {
      toast.error(err instanceof ApiError ? err.message : 'Gagal membuka pembayaran Midtrans.');
    },
  });

  const syncMutation = useMutation({
    mutationFn: (id) => orderApi.syncPaymentStatus(id),
    onSuccess: (res) => {
      toast.success(res.message || 'Status pembayaran berhasil diperbarui.');
      queryClient.invalidateQueries({ queryKey: ['orders', 'my'] });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.myOrderDetail(orderId) });
      queryClient.invalidateQueries({ queryKey: ['tickets', 'my'] });
    },
    onError: (err) => {
      toast.error(err instanceof ApiError ? err.message : 'Gagal memeriksa status pembayaran.');
    },
  });

  if (orderQuery.isLoading) return <PageLoader label="Memuat detail pesanan..." />;
  if (orderQuery.isError || !orderQuery.data) {
    return (
      <ErrorState
        title="Pesanan tidak ditemukan"
        message={orderQuery.error?.message || 'Data pesanan tidak tersedia.'}
        onRetry={() => orderQuery.refetch()}
      />
    );
  }

  const order = orderQuery.data;
  const isExpired = Boolean(order.expires_at && new Date(order.expires_at).getTime() < Date.now());
  const canPay = order.status === 'pending_payment' && !isExpired;
  const canCancel = order.status === 'pending_payment';
  const statusLabel = ORDER_STATUS_META[order.status]?.label ?? order.status;

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Pesanan ${order.order_code}`}
        description={order.event?.title ?? 'Detail pesanan tiket event'}
        breadcrumbs={
          <Breadcrumbs
            items={[
              { label: 'Beranda', to: '/' },
              { label: 'Riwayat Pesanan', to: '/user/bookings' },
              { label: order.order_code },
            ]}
          />
        }
        actions={
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" asChild>
              <Link to="/user/bookings">
                <ArrowLeft className="h-4 w-4" />
                Kembali
              </Link>
            </Button>
            {canCancel && (
              <Button
                variant="outline"
                size="sm"
                className="border-red-200 text-red-600 hover:bg-red-50 hover:text-red-700"
                onClick={() => setCancelOpen(true)}
              >
                <XCircle className="h-4 w-4" />
                Batalkan Pesanan
              </Button>
            )}
          </div>
        }
      />

      {order.status === 'paid' && (
        <div className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
          <div>
            <p className="font-semibold">Pembayaran Berhasil</p>
            <p className="mt-0.5 text-xs text-emerald-800">
              Dikonfirmasi pada {formatDateTime(order.paid_at)}. Tiket digital Anda sudah terbit.
            </p>
          </div>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between gap-2">
                <CardTitle>Rincian Pesanan</CardTitle>
                <OrderStatusBadge status={order.status} />
              </div>
              <CardDescription>Dibuat pada {formatDateTime(order.created_at)}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-3 rounded-lg bg-slate-50 p-4 text-sm sm:grid-cols-2">
                <div>
                  <p className="text-xs text-slate-500">Kode Booking</p>
                  <p className="font-mono font-semibold text-slate-900">{order.order_code}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Event</p>
                  <p className="font-semibold text-slate-900">{order.event?.title ?? '-'}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Jadwal Event</p>
                  <p className="font-medium text-slate-700">
                    {formatDateTime(order.event?.starts_at)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Batas Pembayaran</p>
                  <p className="font-medium text-slate-700">{formatDateTime(order.expires_at)}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Metode Pembayaran</p>
                  <p className="font-medium text-slate-700">{formatPaymentMethod(order)}</p>
                </div>
                {order.paid_at && (
                  <div>
                    <p className="text-xs text-slate-500">Waktu Pembayaran</p>
                    <p className="font-medium text-slate-700">{formatDateTime(order.paid_at)}</p>
                  </div>
                )}
              </div>

              <div className="divide-y divide-slate-100 rounded-lg border border-slate-200">
                {(order.items ?? []).map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between px-4 py-3 text-sm"
                  >
                    <div>
                      <p className="font-medium text-slate-900">{item.ticket_name}</p>
                      <p className="text-xs text-slate-500">
                        {formatCurrency(item.unit_price)} × {item.quantity}
                      </p>
                    </div>
                    <p className="font-semibold text-slate-900">{formatCurrency(item.subtotal)}</p>
                  </div>
                ))}
                <div className="flex items-center justify-between bg-slate-50 px-4 py-3.5 text-base font-bold">
                  <span>Total Tagihan</span>
                  <span className="text-indigo-700">{formatCurrency(order.total_amount)}</span>
                </div>
              </div>
            </CardContent>
          </Card>

          {order.status === 'paid' && order.tickets && order.tickets.length > 0 && (
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <Ticket className="h-5 w-5 text-indigo-700" />
                    Tiket Digital ({order.tickets.length})
                  </CardTitle>
                  <CardDescription>
                    Tunjukkan kode tiket berikut saat registrasi di lokasi event.
                  </CardDescription>
                </div>
                <Button size="sm" variant="outline" asChild>
                  <Link to="/user/my-tickets">Buka Tiket Saya</Link>
                </Button>
              </CardHeader>
              <CardContent className="space-y-3">
                {order.tickets.map((ticket) => (
                  <div
                    key={ticket.id}
                    className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50/70 px-4 py-3"
                  >
                    <div>
                      <p className="text-xs text-slate-500">Kode Tiket</p>
                      <p className="font-mono text-sm font-bold text-slate-900">
                        {ticket.ticket_code}
                      </p>
                    </div>
                    <TicketStatusBadge status={ticket.status} />
                  </div>
                ))}
              </CardContent>
            </Card>
          )}
        </div>

        <div className="space-y-6 lg:col-span-5">
          <Card>
            <CardHeader>
              <CardTitle>Pembayaran Midtrans</CardTitle>
              <CardDescription>
                Selesaikan pembayaran melalui metode yang tersedia di halaman pembayaran Midtrans.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {canPay ? (
                <>
                  <div className="rounded-lg border border-indigo-200 bg-indigo-50 p-3.5 text-sm text-indigo-900">
                    <p className="font-semibold">Pesanan menunggu pembayaran</p>
                    <p className="mt-1 text-xs text-indigo-800">
                      Total {formatCurrency(order.total_amount)}. Selesaikan pembayaran sebelum{' '}
                      {formatDateTime(order.expires_at)}.
                    </p>
                  </div>
                  <div className="space-y-2.5">
                    <Button
                      type="button"
                      className="w-full"
                      onClick={() => paymentMutation.mutate(order.id)}
                      isLoading={paymentMutation.isPending}
                    >
                      <CreditCard className="h-4 w-4" />
                      Lanjutkan Pembayaran
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      className="w-full"
                      onClick={() => syncMutation.mutate(order.id)}
                      isLoading={syncMutation.isPending}
                    >
                      <RefreshCw className="h-4 w-4" />
                      Cek Status Pembayaran
                    </Button>
                  </div>
                </>
              ) : order.status === 'pending_payment' && isExpired ? (
                <div className="space-y-3">
                  <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-xs text-amber-800">
                    Batas waktu pembayaran untuk pesanan ini telah lewat. Klik tombol di bawah untuk
                    menyinkronkan status terbaru dari Midtrans.
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    className="w-full"
                    onClick={() => syncMutation.mutate(order.id)}
                    isLoading={syncMutation.isPending}
                  >
                    <RefreshCw className="h-4 w-4" />
                    Perbarui Status Pembayaran
                  </Button>
                </div>
              ) : order.status === 'paid' ? (
                <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">
                  Pembayaran berhasil melalui {formatPaymentMethod(order)}. Tiket digital telah
                  diterbitkan.
                </div>
              ) : (
                <p className="text-sm text-slate-600">
                  Status pembayaran: <strong>{statusLabel}</strong>
                </p>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      <ConfirmDialog
        open={cancelOpen}
        onOpenChange={setCancelOpen}
        title="Batalkan Pesanan Ini?"
        description={`Pesanan ${order.order_code} akan dibatalkan dan kuota tiket akan dikembalikan.`}
        confirmLabel="Ya, Batalkan"
        variant="destructive"
        isLoading={cancelMutation.isPending}
        onConfirm={() => cancelMutation.mutate(order.id)}
      />
    </div>
  );
}

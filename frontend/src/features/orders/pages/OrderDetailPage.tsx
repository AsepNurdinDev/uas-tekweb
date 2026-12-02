import { useState } from 'react';
import { AlertTriangle, ArrowLeft, CheckCircle2, Clock, Info, Ticket, XCircle } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { ErrorState } from '@/components/feedback/ErrorState';
import { PageLoader } from '@/components/feedback/LoadingState';
import { Breadcrumbs } from '@/components/shared/Breadcrumbs';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { PageHeader } from '@/components/shared/PageHeader';
import { OrderStatusBadge, TicketStatusBadge } from '@/components/shared/StatusBadge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { PaymentProofUploadForm } from '@/features/orders/components/PaymentProofUploadForm';
import { useCancelMyOrder, useMyOrderDetail } from '@/features/orders/hooks/useOrders';
import { formatCurrency, formatDateTime, resolveStorageUrl } from '@/lib/utils';

export default function OrderDetailPage() {
  const { id = '' } = useParams();
  const [cancelOpen, setCancelOpen] = useState(false);

  const orderQuery = useMyOrderDetail(id);
  const cancelMutation = useCancelMyOrder();

  if (orderQuery.isLoading) {
    return <PageLoader label="Memuat detail pesanan..." />;
  }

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
  const canUploadProof = order.status === 'pending_payment' && !isExpired;
  const canCancel = order.status === 'pending_payment' || order.status === 'pending_verification';
  const proofUrl = resolveStorageUrl(order.payment_proof_url);

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Pesanan ${order.order_code}`}
        description={order.event?.title ?? 'Detail pesanan tiket event'}
        breadcrumbs={
          <Breadcrumbs
            items={[
              { label: 'Dashboard', to: '/dashboard' },
              { label: 'Pesanan Saya', to: '/dashboard/orders' },
              { label: order.order_code },
            ]}
          />
        }
        actions={
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" asChild>
              <Link to="/dashboard/orders">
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

      {/* Status Alert Banners */}
      {order.status === 'pending_verification' && (
        <div className="flex items-start gap-3 rounded-xl border border-blue-200 bg-blue-50 p-4 text-sm text-blue-900">
          <Clock className="mt-0.5 h-5 w-5 shrink-0 text-blue-600" />
          <div>
            <p className="font-semibold">Menunggu Verifikasi Admin</p>
            <p className="mt-0.5 text-xs text-blue-800">
              Bukti pembayaran Anda telah diterima. Admin akan memeriksa bukti transfer dan
              menerbitkan tiket digital setelah disetujui.
            </p>
          </div>
        </div>
      )}

      {order.status === 'paid' && (
        <div className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
          <div>
            <p className="font-semibold">Pembayaran Terverifikasi</p>
            <p className="mt-0.5 text-xs text-emerald-800">
              Pembayaran telah dikonfirmasi pada {formatDateTime(order.paid_at)}. Tiket digital Anda
              sudah diterbitkan dan siap digunakan.
            </p>
          </div>
        </div>
      )}

      {order.status === 'rejected' && (
        <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-900">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
          <div>
            <p className="font-semibold">Pembayaran Ditolak</p>
            <p className="mt-0.5 text-xs text-red-800">
              {order.admin_note ||
                'Bukti pembayaran ditolak oleh Admin. Kuota tiket telah dikembalikan.'}
            </p>
          </div>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          {/* Summary */}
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

          {/* Issued Digital Tickets */}
          {order.status === 'paid' && order.tickets && order.tickets.length > 0 && (
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <Ticket className="h-5 w-5 text-indigo-700" />
                    Tiket Digital Diterbitkan ({order.tickets.length})
                  </CardTitle>
                  <CardDescription>
                    Tunjukkan kode tiket berikut saat registrasi ulang di lokasi event.
                  </CardDescription>
                </div>
                <Button size="sm" variant="outline" asChild>
                  <Link to="/dashboard/tickets">Buka Halaman Tiket</Link>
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

        {/* Payment Proof Column */}
        <div className="space-y-6 lg:col-span-5">
          <Card>
            <CardHeader>
              <CardTitle>Pembayaran Transfer Bank Manual</CardTitle>
              <CardDescription>
                Selesaikan pembayaran sesuai total tagihan sebelum batas waktu berakhir.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-5">
              {order.status === 'pending_payment' && (
                <div className="flex items-start gap-2.5 rounded-lg border border-slate-200 bg-slate-50 p-3.5 text-xs text-slate-700">
                  <Info className="mt-0.5 h-4 w-4 shrink-0 text-indigo-700" />
                  <div className="space-y-1">
                    <p className="font-semibold text-slate-900">Instruksi Pembayaran</p>
                    <p>
                      Lakukan transfer bank manual sesuai nominal tagihan (
                      <strong>{formatCurrency(order.total_amount)}</strong>) melalui rekening resmi
                      penyelenggara, lalu unggah bukti transfer di bawah ini sebelum{' '}
                      <strong>{formatDateTime(order.expires_at)}</strong>.
                    </p>
                  </div>
                </div>
              )}

              {canUploadProof ? (
                <PaymentProofUploadForm orderId={order.id} />
              ) : order.status === 'pending_payment' && isExpired ? (
                <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-xs text-amber-800">
                  Batas waktu pembayaran untuk pesanan ini telah lewat. Silakan buat pesanan baru
                  jika tiket masih tersedia.
                </div>
              ) : null}

              {proofUrl && (
                <div className="space-y-2.5">
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Bukti Transfer Terunggah
                  </p>
                  <a
                    href={proofUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="block overflow-hidden rounded-xl border border-slate-200 bg-slate-50"
                  >
                    <img
                      src={proofUrl}
                      alt={`Bukti pembayaran ${order.order_code}`}
                      className="max-h-72 w-full object-contain"
                    />
                  </a>
                  {order.payment_note && (
                    <div className="rounded-lg bg-slate-50 p-3 text-xs text-slate-600">
                      <span className="font-semibold text-slate-800">Catatan Anda:</span>{' '}
                      {order.payment_note}
                    </div>
                  )}
                </div>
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
        onConfirm={() => {
          cancelMutation.mutate(order.id, {
            onSuccess: () => setCancelOpen(false),
          });
        }}
      />
    </div>
  );
}

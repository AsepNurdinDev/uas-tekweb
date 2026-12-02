import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle,
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Clock,
  Eye,
  Info,
  ReceiptText,
  Ticket,
  Upload,
  XCircle,
} from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { EmptyState, ErrorState, PageLoader, TableSkeleton } from '@/components/common/Feedback';
import {
  Breadcrumbs,
  ConfirmDialog,
  OrderStatusBadge,
  PageHeader,
  Pagination,
  TicketStatusBadge,
} from '@/components/common/PageElements';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Select,
} from '@/components/common/ui';
import { PaymentProofUploadForm } from '@/components/event/PaymentProofUploadForm';
import { ApiError, orderApi, QUERY_KEYS, resolveStorageUrl } from '@/utils/api';
import { formatCurrency, formatDateTime } from '@/utils/formatDate';

function BookingDetailView({ orderId }) {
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
              Dikonfirmasi pada {formatDateTime(order.paid_at)}. Tiket digital Anda sudah terbit.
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
              {order.admin_note || 'Bukti pembayaran ditolak Admin. Kuota tiket telah dikembalikan.'}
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
              <CardTitle>Pembayaran Transfer Bank Manual</CardTitle>
              <CardDescription>
                Selesaikan pembayaran sesuai total tagihan sebelum batas waktu berakhir.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-5">
              {order.status === 'pending_payment' && (
                <div className="flex items-start gap-2.5 rounded-lg border border-slate-200 bg-slate-50 p-3.5 text-xs text-slate-700">
                  <Info className="mt-0.5 h-4 w-4 shrink-0 text-indigo-700" />
                  <p>
                    Lakukan transfer bank manual sesuai nominal{' '}
                    <strong>{formatCurrency(order.total_amount)}</strong> lalu unggah bukti
                    transfer sebelum <strong>{formatDateTime(order.expires_at)}</strong>.
                  </p>
                </div>
              )}

              {canUploadProof ? (
                <PaymentProofUploadForm orderId={order.id} />
              ) : order.status === 'pending_payment' && isExpired ? (
                <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-xs text-amber-800">
                  Batas waktu pembayaran untuk pesanan ini telah lewat.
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
        onConfirm={() => cancelMutation.mutate(order.id)}
      />
    </div>
  );
}

export default function BookingPage() {
  const { id } = useParams();
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState('');
  const [cancelTarget, setCancelTarget] = useState(null);
  const queryClient = useQueryClient();

  const ordersQuery = useQuery({
    queryKey: QUERY_KEYS.myOrders(page),
    queryFn: () => orderApi.getMyOrders(page),
    enabled: !id,
    placeholderData: (prev) => prev,
  });

  const cancelMutation = useMutation({
    mutationFn: (orderId) => orderApi.cancelMyOrder(orderId),
    onSuccess: (res) => {
      toast.success(res.message || 'Pesanan dibatalkan.');
      queryClient.invalidateQueries({ queryKey: ['orders', 'my'] });
      setCancelTarget(null);
    },
    onError: (err) => {
      toast.error(err instanceof ApiError ? err.message : 'Gagal membatalkan pesanan.');
    },
  });

  const orders = useMemo(() => {
    const list = ordersQuery.data?.data ?? [];
    if (!statusFilter) return list;
    return list.filter((o) => o.status === statusFilter);
  }, [ordersQuery.data?.data, statusFilter]);

  if (id) return <BookingDetailView orderId={id} />;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Riwayat Pesanan"
        description="Kelola pemesanan tiket, unggah bukti transfer, dan pantau status verifikasi."
        actions={
          <div className="w-full sm:w-56">
            <Select
              aria-label="Filter status pesanan"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="">Semua Status</option>
              <option value="pending_payment">Menunggu Pembayaran</option>
              <option value="pending_verification">Menunggu Verifikasi</option>
              <option value="paid">Lunas / Terverifikasi</option>
              <option value="rejected">Pembayaran Ditolak</option>
              <option value="cancelled">Dibatalkan</option>
              <option value="expired">Kedaluwarsa</option>
            </Select>
          </div>
        }
      />

      {ordersQuery.isLoading ? (
        <TableSkeleton rows={5} cols={4} />
      ) : ordersQuery.isError ? (
        <ErrorState message={ordersQuery.error.message} onRetry={() => ordersQuery.refetch()} />
      ) : orders.length === 0 ? (
        <EmptyState
          icon={<ReceiptText className="h-6 w-6" />}
          title={statusFilter ? 'Tidak ada pesanan dengan status ini' : 'Belum ada pesanan tiket'}
          description="Jelajahi event di beranda untuk memesan tiket pertama Anda."
          action={
            statusFilter ? (
              <Button variant="outline" onClick={() => setStatusFilter('')}>
                Tampilkan Semua
              </Button>
            ) : (
              <Button asChild>
                <Link to="/">Lihat Event</Link>
              </Button>
            )
          }
        />
      ) : (
        <div className="space-y-4">
          {orders.map((order) => {
            const canCancel =
              order.status === 'pending_payment' || order.status === 'pending_verification';
            return (
              <Card key={order.id} className="p-5">
                <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-semibold text-indigo-700">
                        {order.order_code}
                      </span>
                      <OrderStatusBadge status={order.status} />
                      {order.payment_proof_url ? (
                        <Badge variant="outline">Bukti Terunggah</Badge>
                      ) : order.status === 'pending_payment' ? (
                        <Badge variant="warning">Belum Unggah Bukti</Badge>
                      ) : null}
                    </div>

                    <h3 className="text-base font-semibold text-slate-900">
                      {order.event?.title ?? 'Event'}
                    </h3>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="h-3.5 w-3.5" />
                        Dipesan: {formatDateTime(order.created_at)}
                      </span>
                      {order.expires_at && order.status === 'pending_payment' && (
                        <span className="font-medium text-amber-700">
                          Batas bayar: {formatDateTime(order.expires_at)}
                        </span>
                      )}
                    </div>

                    {order.status === 'rejected' && order.admin_note && (
                      <div className="mt-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                        <strong>Alasan penolakan:</strong> {order.admin_note}
                      </div>
                    )}
                  </div>

                  <div className="flex flex-col gap-3 border-t border-slate-100 pt-3 md:items-end md:border-t-0 md:pt-0">
                    <div className="md:text-right">
                      <p className="text-xs text-slate-500">Total Pembayaran</p>
                      <p className="text-lg font-bold text-slate-900">
                        {formatCurrency(order.total_amount)}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {order.status === 'pending_payment' ? (
                        <Button size="sm" asChild>
                          <Link to={`/user/bookings/${order.id}`}>
                            <Upload className="h-3.5 w-3.5" />
                            Unggah Bukti Bayar
                          </Link>
                        </Button>
                      ) : (
                        <Button variant="outline" size="sm" asChild>
                          <Link to={`/user/bookings/${order.id}`}>
                            <Eye className="h-3.5 w-3.5" />
                            Detail Pesanan
                          </Link>
                        </Button>
                      )}

                      {canCancel && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => setCancelTarget(order)}
                          className="text-red-600 hover:bg-red-50 hover:text-red-700"
                        >
                          <XCircle className="h-3.5 w-3.5" />
                          Batalkan
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
              </Card>
            );
          })}

          <Pagination meta={ordersQuery.data?.meta} onPageChange={setPage} />
        </div>
      )}

      <ConfirmDialog
        open={Boolean(cancelTarget)}
        onOpenChange={(open) => !open && setCancelTarget(null)}
        title="Batalkan Pesanan Tiket?"
        description={`Pesanan ${cancelTarget?.order_code ?? ''} akan dibatalkan dan kuota tiket akan dikembalikan.`}
        confirmLabel="Ya, Batalkan Pesanan"
        variant="destructive"
        isLoading={cancelMutation.isPending}
        onConfirm={() => cancelTarget && cancelMutation.mutate(cancelTarget.id)}
      />
    </div>
  );
}

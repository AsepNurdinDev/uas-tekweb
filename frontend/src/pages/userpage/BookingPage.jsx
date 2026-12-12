import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Calendar, CreditCard, Eye, ReceiptText, XCircle } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { EmptyState, ErrorState, TableSkeleton } from '@/components/common/Feedback';
import {
  ConfirmDialog,
  OrderStatusBadge,
  PageHeader,
  Pagination,
} from '@/components/common/PageElements';
import { Badge, Button, Card, Select } from '@/components/common/ui';
import { BookingDetailView } from '@/components/event/BookingDetailView';
import { ApiError, formatPaymentMethod, orderApi, QUERY_KEYS } from '@/utils/api';
import { formatCurrency, formatDateTime } from '@/utils/formatDate';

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
        description="Kelola pemesanan tiket dan pantau status pembayaran Midtrans."
        actions={
          <div className="w-full sm:w-56">
            <Select
              aria-label="Filter status pesanan"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="">Semua Status</option>
              <option value="pending_payment">Menunggu Pembayaran</option>
              <option value="paid">Lunas</option>
              <option value="cancelled">Dibatalkan</option>
              <option value="expired">Kedaluwarsa</option>
              <option value="refunded">Dana Dikembalikan</option>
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
            const canCancel = order.status === 'pending_payment';
            const paymentLabel = formatPaymentMethod(order);

            return (
              <Card key={order.id} className="p-5">
                <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-semibold text-indigo-700">
                        {order.order_code}
                      </span>
                      <OrderStatusBadge status={order.status} />
                      {paymentLabel !== '-' && <Badge variant="outline">{paymentLabel}</Badge>}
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
                            <CreditCard className="h-3.5 w-3.5" />
                            Bayar Sekarang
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

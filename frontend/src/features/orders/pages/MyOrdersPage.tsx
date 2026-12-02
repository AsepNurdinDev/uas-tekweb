import { useMemo, useState } from 'react';
import { Calendar, Eye, ReceiptText, Upload, XCircle } from 'lucide-react';
import { Link } from 'react-router-dom';
import { EmptyState } from '@/components/feedback/EmptyState';
import { ErrorState } from '@/components/feedback/ErrorState';
import { TableSkeleton } from '@/components/feedback/LoadingState';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { PageHeader } from '@/components/shared/PageHeader';
import { Pagination } from '@/components/shared/Pagination';
import { OrderStatusBadge } from '@/components/shared/StatusBadge';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Select } from '@/components/ui/select';
import { useCancelMyOrder, useMyOrders } from '@/features/orders/hooks/useOrders';
import { formatCurrency, formatDateTime } from '@/lib/utils';
import type { Order, OrderStatus } from '@/types/api';

export default function MyOrdersPage() {
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState<OrderStatus | ''>('');
  const [cancelTarget, setCancelTarget] = useState<Order | null>(null);

  const ordersQuery = useMyOrders(page);
  const cancelMutation = useCancelMyOrder();

  const orders = useMemo(() => {
    const list = ordersQuery.data?.data ?? [];
    if (!statusFilter) return list;
    return list.filter((o) => o.status === statusFilter);
  }, [ordersQuery.data?.data, statusFilter]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Pesanan Saya"
        description="Kelola tagihan tiket, unggah bukti transfer manual, dan pantau status verifikasi."
        actions={
          <div className="w-full sm:w-56">
            <Select
              aria-label="Filter status pesanan"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as OrderStatus | '')}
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
          description={
            statusFilter
              ? 'Ubah filter status untuk melihat pesanan lainnya.'
              : 'Jelajahi katalog event dan pesan tiket pertama Anda.'
          }
          action={
            statusFilter ? (
              <Button variant="outline" onClick={() => setStatusFilter('')}>
                Tampilkan Semua
              </Button>
            ) : (
              <Button asChild>
                <Link to="/events">Jelajahi Event</Link>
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
                          <Link to={`/dashboard/orders/${order.id}`}>
                            <Upload className="h-3.5 w-3.5" />
                            Unggah Bukti Bayar
                          </Link>
                        </Button>
                      ) : (
                        <Button variant="outline" size="sm" asChild>
                          <Link to={`/dashboard/orders/${order.id}`}>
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
        onConfirm={() => {
          if (!cancelTarget) return;
          cancelMutation.mutate(cancelTarget.id, {
            onSuccess: () => setCancelTarget(null),
          });
        }}
      />
    </div>
  );
}

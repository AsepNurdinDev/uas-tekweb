import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Eye, ReceiptText, Search, Ticket } from 'lucide-react';
import { EmptyState, ErrorState, TableSkeleton } from '@/components/common/Feedback';
import {
  OrderStatusBadge,
  PageHeader,
  Pagination,
  TicketStatusBadge,
} from '@/components/common/PageElements';
import {
  Badge,
  Button,
  Card,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  Input,
  Select,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/common/ui';
import { formatPaymentMethod, orderApi, QUERY_KEYS } from '@/utils/api';
import { formatCurrency, formatDateTime } from '@/utils/formatDate';

export default function BookingManagementPage({
  title = 'Manajemen Pesanan',
  description = 'Pantau seluruh transaksi pemesanan tiket dan status pembayaran Midtrans secara otomatis.',
}) {
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState('');
  const [bookingSearch, setBookingSearch] = useState('');
  const [selectedOrder, setSelectedOrder] = useState(null);

  const ordersQuery = useQuery({
    queryKey: QUERY_KEYS.adminOrders({ status, page }),
    queryFn: () => orderApi.getAdminOrders({ status, page }),
    placeholderData: (prev) => prev,
  });

  const filteredOrders = useMemo(() => {
    const items = ordersQuery.data?.data ?? [];
    const q = bookingSearch.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (order) =>
        order.order_code.toLowerCase().includes(q) ||
        (order.event?.title ?? '').toLowerCase().includes(q) ||
        (order.user?.name ?? '').toLowerCase().includes(q),
    );
  }, [ordersQuery.data?.data, bookingSearch]);

  return (
    <div className="space-y-6">
      <PageHeader title={title} description={description} />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 sm:max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <Input
            value={bookingSearch}
            onChange={(e) => setBookingSearch(e.target.value)}
            placeholder="Cari kode booking, pembeli, atau event..."
            aria-label="Cari kode booking"
            className="pl-9"
          />
        </div>

        <div className="w-full sm:w-56">
          <Select
            aria-label="Filter status pembayaran"
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
          >
            <option value="">Semua Status</option>
            <option value="pending_payment">Menunggu Pembayaran</option>
            <option value="paid">Lunas</option>
            <option value="cancelled">Dibatalkan</option>
            <option value="expired">Kedaluwarsa</option>
            <option value="refunded">Dana Dikembalikan</option>
          </Select>
        </div>
      </div>

      {ordersQuery.isLoading ? (
        <TableSkeleton rows={6} cols={5} />
      ) : ordersQuery.isError ? (
        <ErrorState message={ordersQuery.error.message} onRetry={() => ordersQuery.refetch()} />
      ) : filteredOrders.length === 0 ? (
        <EmptyState
          icon={<ReceiptText className="h-6 w-6" />}
          title="Tidak ada pesanan ditemukan"
          description="Belum ada pesanan yang cocok dengan filter saat ini."
        />
      ) : (
        <Card className="overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Kode Booking</TableHead>
                <TableHead>Pembeli & Event</TableHead>
                <TableHead>Total</TableHead>
                <TableHead>Metode Bayar</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Aksi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredOrders.map((order) => (
                <TableRow key={order.id}>
                  <TableCell>
                    <p className="font-mono text-xs font-semibold text-indigo-700">
                      {order.order_code}
                    </p>
                    <p className="text-[11px] text-slate-400">{formatDateTime(order.created_at)}</p>
                  </TableCell>
                  <TableCell>
                    <p className="font-medium text-slate-900">{order.event?.title ?? '-'}</p>
                    <p className="text-xs text-slate-500">
                      {order.user?.name ? `${order.user.name} • ` : ''}
                      {order.items?.reduce((sum, i) => sum + i.quantity, 0) ?? 0} tiket
                    </p>
                  </TableCell>
                  <TableCell className="whitespace-nowrap font-semibold text-slate-900">
                    {formatCurrency(order.total_amount)}
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline">{formatPaymentMethod(order)}</Badge>
                  </TableCell>
                  <TableCell>
                    <OrderStatusBadge status={order.status} />
                  </TableCell>
                  <TableCell className="text-right">
                    <Button variant="outline" size="sm" onClick={() => setSelectedOrder(order)}>
                      <Eye className="h-3.5 w-3.5" />
                      Detail
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>

          <div className="p-4">
            <Pagination meta={ordersQuery.data?.meta} onPageChange={setPage} />
          </div>
        </Card>
      )}

      <Dialog
        open={Boolean(selectedOrder)}
        onOpenChange={(open) => !open && setSelectedOrder(null)}
      >
        <DialogContent className="max-w-2xl">
          {selectedOrder && (
            <>
              <DialogHeader>
                <div className="mb-1 flex items-center gap-2">
                  <span className="font-mono text-xs font-semibold text-indigo-700">
                    {selectedOrder.order_code}
                  </span>
                  <OrderStatusBadge status={selectedOrder.status} />
                </div>
                <DialogTitle>{selectedOrder.event?.title ?? 'Detail Pesanan'}</DialogTitle>
                <DialogDescription>
                  {selectedOrder.user?.name ? `Pembeli: ${selectedOrder.user.name} • ` : ''}
                  Dibuat pada {formatDateTime(selectedOrder.created_at)}
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-4 text-sm">
                <div className="grid gap-3 rounded-lg bg-slate-50 p-3.5 text-xs sm:grid-cols-2">
                  <div>
                    <p className="text-slate-500">Metode Pembayaran</p>
                    <p className="mt-0.5 font-semibold text-slate-900">
                      {formatPaymentMethod(selectedOrder)}
                    </p>
                  </div>
                  <div>
                    <p className="text-slate-500">Gateway</p>
                    <p className="mt-0.5 font-semibold uppercase text-slate-900">
                      {selectedOrder.payment_gateway || '-'}
                    </p>
                  </div>
                  {selectedOrder.payment_transaction_id && (
                    <div className="sm:col-span-2">
                      <p className="text-slate-500">ID Transaksi Midtrans</p>
                      <p className="mt-0.5 font-mono font-medium text-slate-900">
                        {selectedOrder.payment_transaction_id}
                      </p>
                    </div>
                  )}
                  <div>
                    <p className="text-slate-500">Batas Pembayaran</p>
                    <p className="mt-0.5 font-medium text-slate-700">
                      {formatDateTime(selectedOrder.expires_at)}
                    </p>
                  </div>
                  {selectedOrder.paid_at && (
                    <div>
                      <p className="text-slate-500">Waktu Lunas</p>
                      <p className="mt-0.5 font-medium text-emerald-700">
                        {formatDateTime(selectedOrder.paid_at)}
                      </p>
                    </div>
                  )}
                </div>

                <div className="divide-y divide-slate-100 rounded-lg border border-slate-200">
                  {(selectedOrder.items ?? []).map((item) => (
                    <div key={item.id} className="flex items-center justify-between px-3.5 py-2.5">
                      <div>
                        <p className="font-medium text-slate-900">{item.ticket_name}</p>
                        <p className="text-xs text-slate-500">
                          {formatCurrency(item.unit_price)} × {item.quantity}
                        </p>
                      </div>
                      <span className="font-semibold">{formatCurrency(item.subtotal)}</span>
                    </div>
                  ))}
                  <div className="flex items-center justify-between bg-slate-50 px-3.5 py-3 font-bold">
                    <span>Total Tagihan</span>
                    <span className="text-indigo-700">
                      {formatCurrency(selectedOrder.total_amount)}
                    </span>
                  </div>
                </div>

                {selectedOrder.tickets && selectedOrder.tickets.length > 0 && (
                  <div className="space-y-2">
                    <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
                      <Ticket className="h-3.5 w-3.5 text-indigo-600" />
                      Tiket Terbit ({selectedOrder.tickets.length})
                    </p>
                    <div className="space-y-1.5">
                      {selectedOrder.tickets.map((ticket) => (
                        <div
                          key={ticket.id}
                          className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-3 py-2"
                        >
                          <span className="font-mono text-xs font-semibold text-slate-900">
                            {ticket.ticket_code}
                          </span>
                          <TicketStatusBadge status={ticket.status} />
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

import { useMemo, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { CheckCircle2, Eye, ReceiptText, Search, XCircle } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { EmptyState } from '@/components/feedback/EmptyState';
import { ErrorState } from '@/components/feedback/ErrorState';
import { TableSkeleton } from '@/components/feedback/LoadingState';
import { FormField } from '@/components/forms/FormField';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { PageHeader } from '@/components/shared/PageHeader';
import { Pagination } from '@/components/shared/Pagination';
import { OrderStatusBadge } from '@/components/shared/StatusBadge';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Textarea } from '@/components/ui/textarea';
import {
  useAdminOrders,
  useRejectPayment,
  useVerifyPayment,
} from '@/features/orders/hooks/useOrders';
import {
  rejectPaymentSchema,
  type RejectPaymentFormValues,
} from '@/features/orders/schemas/orderSchema';
import { formatCurrency, formatDateTime, resolveStorageUrl } from '@/lib/utils';
import type { Order, OrderStatus } from '@/types/api';

interface AdminOrdersPageProps {
  defaultStatus?: OrderStatus | '';
  title?: string;
  description?: string;
}

export default function AdminOrdersPage({
  defaultStatus = '',
  title = 'Manajemen Pesanan',
  description = 'Pantau seluruh transaksi pemesanan tiket dan verifikasi bukti pembayaran transfer bank.',
}: AdminOrdersPageProps) {
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState<OrderStatus | ''>(defaultStatus);
  const [bookingSearch, setBookingSearch] = useState('');
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [verifyTarget, setVerifyTarget] = useState<Order | null>(null);
  const [rejectTarget, setRejectTarget] = useState<Order | null>(null);

  const ordersQuery = useAdminOrders({ status, page });
  const verifyMutation = useVerifyPayment();
  const rejectMutation = useRejectPayment();

  const rejectForm = useForm<RejectPaymentFormValues>({
    resolver: zodResolver(rejectPaymentSchema),
    defaultValues: { reason: '' },
  });

  const filteredOrders = useMemo(() => {
    const items = ordersQuery.data?.data ?? [];
    const q = bookingSearch.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (order) =>
        order.order_code.toLowerCase().includes(q) ||
        (order.event?.title ?? '').toLowerCase().includes(q),
    );
  }, [ordersQuery.data?.data, bookingSearch]);

  const openReject = (order: Order) => {
    rejectForm.reset({ reason: '' });
    setRejectTarget(order);
  };

  return (
    <div className="space-y-6">
      <PageHeader title={title} description={description} />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 sm:max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <Input
            value={bookingSearch}
            onChange={(e) => setBookingSearch(e.target.value)}
            placeholder="Cari kode booking atau judul event..."
            aria-label="Cari kode booking"
            className="pl-9"
          />
        </div>

        <div className="w-full sm:w-56">
          <Select
            aria-label="Filter status pembayaran"
            value={status}
            onChange={(e) => {
              setStatus(e.target.value as OrderStatus | '');
              setPage(1);
            }}
          >
            <option value="">Semua Status</option>
            <option value="pending_verification">Menunggu Verifikasi</option>
            <option value="pending_payment">Menunggu Pembayaran</option>
            <option value="paid">Lunas / Terverifikasi</option>
            <option value="rejected">Ditolak</option>
            <option value="cancelled">Dibatalkan</option>
            <option value="expired">Kedaluwarsa</option>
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
          description={
            status === 'pending_verification'
              ? 'Semua bukti pembayaran yang masuk telah diverifikasi.'
              : 'Belum ada pesanan yang cocok dengan filter saat ini.'
          }
        />
      ) : (
        <Card className="overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Kode Booking</TableHead>
                <TableHead>Event</TableHead>
                <TableHead>Total</TableHead>
                <TableHead>Bukti Bayar</TableHead>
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
                      {order.items?.reduce((sum, i) => sum + i.quantity, 0) ?? 0} tiket
                    </p>
                  </TableCell>
                  <TableCell className="whitespace-nowrap font-semibold text-slate-900">
                    {formatCurrency(order.total_amount)}
                  </TableCell>
                  <TableCell>
                    {order.payment_proof_url ? (
                      <Badge variant="outline">Ada Bukti</Badge>
                    ) : (
                      <span className="text-xs text-slate-400">Belum ada</span>
                    )}
                  </TableCell>
                  <TableCell>
                    <OrderStatusBadge status={order.status} />
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <Button variant="outline" size="sm" onClick={() => setSelectedOrder(order)}>
                        <Eye className="h-3.5 w-3.5" />
                        Periksa
                      </Button>
                      {order.status === 'pending_verification' && (
                        <>
                          <Button
                            variant="success"
                            size="sm"
                            onClick={() => setVerifyTarget(order)}
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Setujui
                          </Button>
                          <Button variant="destructive" size="sm" onClick={() => openReject(order)}>
                            <XCircle className="h-3.5 w-3.5" />
                            Tolak
                          </Button>
                        </>
                      )}
                    </div>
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

      {/* Order & Payment Proof Inspection Dialog */}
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
                  Dibuat pada {formatDateTime(selectedOrder.created_at)}
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-4 text-sm">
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

                {selectedOrder.payment_proof_url ? (
                  <div className="space-y-2">
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Bukti Transfer Bank
                    </p>
                    <a
                      href={resolveStorageUrl(selectedOrder.payment_proof_url) ?? undefined}
                      target="_blank"
                      rel="noreferrer"
                      className="block overflow-hidden rounded-xl border border-slate-200 bg-slate-50"
                    >
                      <img
                        src={resolveStorageUrl(selectedOrder.payment_proof_url) ?? undefined}
                        alt={`Bukti bayar ${selectedOrder.order_code}`}
                        className="max-h-72 w-full object-contain"
                      />
                    </a>
                    {selectedOrder.payment_note && (
                      <div className="rounded-lg bg-slate-50 p-3 text-xs text-slate-700">
                        <strong>Catatan Pembeli:</strong> {selectedOrder.payment_note}
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="rounded-lg border border-dashed border-slate-300 p-4 text-center text-xs text-slate-500">
                    Pembeli belum mengunggah bukti pembayaran.
                  </div>
                )}

                {selectedOrder.admin_note && (
                  <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700">
                    <strong>Catatan Penolakan Admin:</strong> {selectedOrder.admin_note}
                  </div>
                )}
              </div>

              {selectedOrder.status === 'pending_verification' && (
                <DialogFooter>
                  <Button
                    variant="destructive"
                    onClick={() => {
                      const target = selectedOrder;
                      setSelectedOrder(null);
                      openReject(target);
                    }}
                  >
                    Tolak Pembayaran
                  </Button>
                  <Button
                    variant="success"
                    onClick={() => {
                      const target = selectedOrder;
                      setSelectedOrder(null);
                      setVerifyTarget(target);
                    }}
                  >
                    Verifikasi & Terbitkan Tiket
                  </Button>
                </DialogFooter>
              )}
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Approve Payment Confirm Dialog */}
      <ConfirmDialog
        open={Boolean(verifyTarget)}
        onOpenChange={(open) => !open && setVerifyTarget(null)}
        title="Konfirmasi Verifikasi Pembayaran"
        description={`Setujui pembayaran sebesar ${verifyTarget ? formatCurrency(verifyTarget.total_amount) : ''} untuk pesanan ${verifyTarget?.order_code ?? ''}? Tiket digital akan langsung diterbitkan ke akun pembeli.`}
        confirmLabel="Ya, Verifikasi Pembayaran"
        variant="success"
        isLoading={verifyMutation.isPending}
        onConfirm={() => {
          if (!verifyTarget) return;
          verifyMutation.mutate(verifyTarget.id, {
            onSuccess: () => setVerifyTarget(null),
          });
        }}
      />

      {/* Reject Payment Reason Dialog */}
      <Dialog open={Boolean(rejectTarget)} onOpenChange={(open) => !open && setRejectTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Tolak Pembayaran</DialogTitle>
            <DialogDescription>
              Masukkan alasan penolakan untuk pesanan {rejectTarget?.order_code ?? ''}. Kuota tiket
              akan otomatis dikembalikan.
            </DialogDescription>
          </DialogHeader>
          <form
            onSubmit={rejectForm.handleSubmit((values) => {
              if (!rejectTarget) return;
              rejectMutation.mutate(
                { orderId: rejectTarget.id, reason: values.reason },
                { onSuccess: () => setRejectTarget(null) },
              );
            })}
            className="space-y-4"
          >
            <FormField
              id="reject-payment-reason"
              label="Alasan Penolakan"
              required
              error={rejectForm.formState.errors.reason?.message}
            >
              <Textarea
                id="reject-payment-reason"
                rows={4}
                placeholder="Contoh: Nominal transfer tidak sesuai atau gambar bukti transfer buram..."
                {...rejectForm.register('reason')}
              />
            </FormField>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setRejectTarget(null)}
                disabled={rejectMutation.isPending}
              >
                Batal
              </Button>
              <Button type="submit" variant="destructive" isLoading={rejectMutation.isPending}>
                Tolak Pembayaran
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

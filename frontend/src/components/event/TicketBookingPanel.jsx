import { useEffect, useMemo, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  AlertCircle,
  CalendarClock,
  CheckCircle2,
  Info,
  Minus,
  Plus,
  ShoppingBag,
  Ticket,
} from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { TicketSaleStatusBadge } from '@/components/common/PageElements';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/common/ui';
import { ApiError, orderApi } from '@/utils/api';
import { useAuth } from '@/utils/auth';
import {
  cn,
  formatCurrency,
  formatDateRange,
  formatDateTime,
  formatTicketSalePeriod,
  getTicketSaleState,
  isEventBookable,
} from '@/utils/formatDate';

const MAX_QTY_PER_TYPE = 10;

export function TicketBookingPanel({ event }) {
  const navigate = useNavigate();
  const location = useLocation();
  const queryClient = useQueryClient();
  const { isAuthenticated } = useAuth();

  const [quantities, setQuantities] = useState({});
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const timer = window.setInterval(() => setNowMs(Date.now()), 30 * 1000);
    return () => window.clearInterval(timer);
  }, []);

  const createOrderMutation = useMutation({
    mutationFn: ({ eventId, items }) => orderApi.createOrder(eventId, items),
    onSuccess: (res) => {
      toast.success(res.message || 'Pesanan berhasil dibuat.');
      queryClient.invalidateQueries({ queryKey: ['orders', 'my'] });
      queryClient.invalidateQueries({ queryKey: ['events', 'public'] });
      setConfirmOpen(false);
      setQuantities({});
      if (res.payment?.redirect_url) {
        window.location.assign(res.payment.redirect_url);
        return;
      }
      navigate(`/user/bookings/${res.data.id}`);
    },
    onError: (err) => {
      toast.error(err instanceof ApiError ? err.message : 'Gagal membuat pesanan tiket.');
    },
  });

  const ticketTypes = useMemo(() => event.ticket_types ?? [], [event.ticket_types]);
  const bookable = isEventBookable(event, nowMs);

  const ticketEntries = useMemo(
    () =>
      ticketTypes.map((tt) => ({
        ticketType: tt,
        saleState: getTicketSaleState(tt, nowMs),
      })),
    [ticketTypes, nowMs],
  );

  const selectedItems = useMemo(
    () =>
      ticketEntries
        .map(({ ticketType: tt, saleState }) => ({
          ticketType: tt,
          quantity: saleState.isPurchasable ? (quantities[tt.id] ?? 0) : 0,
          subtotal: (saleState.isPurchasable ? (quantities[tt.id] ?? 0) : 0) * tt.price,
        }))
        .filter((row) => row.quantity > 0),
    [ticketEntries, quantities],
  );

  const unavailableReason = useMemo(() => {
    if (bookable) return null;
    if (event?.starts_at && new Date(event.starts_at).getTime() <= nowMs) {
      return 'Pemesanan tiket tidak tersedia karena event telah dimulai.';
    }
    if (ticketEntries.some((entry) => entry.saleState.status === 'upcoming')) {
      return 'Belum ada tiket yang sedang dibuka untuk penjualan saat ini. Periksa jadwal berlaku pada masing-masing tiket.';
    }
    if (
      ticketEntries.length > 0 &&
      ticketEntries.every((entry) => entry.saleState.status === 'expired')
    ) {
      return 'Masa penjualan seluruh jenis tiket untuk event ini telah berakhir.';
    }
    return 'Pemesanan tiket tidak tersedia karena kuota habis atau periode penjualan berakhir.';
  }, [bookable, event?.starts_at, nowMs, ticketEntries]);

  const totalQuantity = useMemo(
    () => selectedItems.reduce((sum, item) => sum + item.quantity, 0),
    [selectedItems],
  );

  const totalAmount = useMemo(
    () => selectedItems.reduce((sum, item) => sum + item.subtotal, 0),
    [selectedItems],
  );

  const updateQty = (ticketTypeId, nextQty, maxAvailable) => {
    const cap = Math.min(maxAvailable, MAX_QTY_PER_TYPE);
    const clamped = Math.max(0, Math.min(cap, nextQty));
    setQuantities((prev) => ({ ...prev, [ticketTypeId]: clamped }));
  };

  const handleCheckoutClick = () => {
    if (!isAuthenticated) {
      navigate('/login', { state: { from: `${location.pathname}${location.search}` } });
      return;
    }
    if (selectedItems.length === 0) return;
    setConfirmOpen(true);
  };

  const handleConfirmOrder = () => {
    createOrderMutation.mutate({
      eventId: event.id,
      items: selectedItems.map((item) => ({
        ticket_type_id: item.ticketType.id,
        quantity: item.quantity,
      })),
    });
  };

  return (
    <>
      <Card className="sticky top-24">
        <CardHeader className="border-b border-slate-100 pb-4">
          <div className="flex items-center justify-between gap-2">
            <CardTitle className="flex items-center gap-2 text-lg">
              <Ticket className="h-5 w-5 text-indigo-700" aria-hidden="true" />
              Pilih Tiket
            </CardTitle>
            {bookable ? (
              <Badge variant="success">Tersedia</Badge>
            ) : (
              <Badge variant="neutral">Tidak Tersedia</Badge>
            )}
          </div>
        </CardHeader>

        <CardContent className="space-y-4 pt-5">
          {!bookable && unavailableReason && (
            <div className="flex items-start gap-2.5 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{unavailableReason}</span>
            </div>
          )}

          {ticketEntries.length === 0 ? (
            <p className="text-sm text-slate-500">Belum ada jenis tiket untuk event ini.</p>
          ) : (
            <div className="space-y-3">
              {ticketEntries.map(({ ticketType: tt, saleState }) => {
                const { available, isPurchasable, status } = saleState;
                const qty = isPurchasable ? (quantities[tt.id] ?? 0) : 0;
                const salePeriodLabel = formatTicketSalePeriod(tt.sales_starts_at, tt.sales_ends_at);

                return (
                  <div
                    key={tt.id}
                    className={cn(
                      'rounded-xl border p-3.5 transition-colors',
                      isPurchasable
                        ? 'border-slate-200 hover:border-slate-300'
                        : 'border-slate-200 bg-slate-50/70 opacity-75',
                    )}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <p className="font-semibold text-slate-900">{tt.name}</p>
                          {status !== 'on_sale' && <TicketSaleStatusBadge status={status} />}
                        </div>
                        {tt.description && (
                          <p className="mt-0.5 text-xs text-slate-500">{tt.description}</p>
                        )}
                      </div>
                      <p className="shrink-0 text-sm font-bold text-indigo-700">
                        {formatCurrency(tt.price)}
                      </p>
                    </div>

                    {salePeriodLabel && (
                      <p className="mt-2 flex items-center gap-1.5 text-[11px] text-slate-500">
                        <CalendarClock className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                        <span>{salePeriodLabel}</span>
                      </p>
                    )}

                    <div className="mt-3 flex items-center justify-between">
                      <span className="text-xs text-slate-500">
                        {status === 'sold_out' ? (
                          <span className="font-medium text-red-600">Kuota habis</span>
                        ) : status === 'expired' ? (
                          <span className="font-medium text-slate-600">
                            Masa penjualan habis
                            {available > 0 ? ` (sisa ${available})` : ''}
                          </span>
                        ) : status === 'upcoming' ? (
                          <span className="font-medium text-blue-700">
                            Dibuka {formatDateTime(tt.sales_starts_at)}
                          </span>
                        ) : (
                          <>
                            Sisa {available} dari {tt.quota} tiket
                          </>
                        )}
                      </span>

                      <div className="flex items-center gap-2">
                        <Button
                          type="button"
                          variant="outline"
                          size="icon"
                          className="h-8 w-8"
                          disabled={!bookable || !isPurchasable || qty <= 0}
                          onClick={() => updateQty(tt.id, qty - 1, available)}
                          aria-label={`Kurangi jumlah ${tt.name}`}
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </Button>
                        <span className="w-6 text-center text-sm font-semibold tabular-nums text-slate-900">
                          {qty}
                        </span>
                        <Button
                          type="button"
                          variant="outline"
                          size="icon"
                          className="h-8 w-8"
                          disabled={
                            !bookable || !isPurchasable || qty >= Math.min(available, MAX_QTY_PER_TYPE)
                          }
                          onClick={() => updateQty(tt.id, qty + 1, available)}
                          aria-label={`Tambah jumlah ${tt.name}`}
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <div className="space-y-2 border-t border-slate-100 pt-4">
            {selectedItems.length > 0 && (
              <div className="space-y-1 text-xs text-slate-600">
                {selectedItems.map((item) => (
                  <div key={item.ticketType.id} className="flex justify-between">
                    <span>
                      {item.ticketType.name} × {item.quantity}
                    </span>
                    <span className="font-medium">{formatCurrency(item.subtotal)}</span>
                  </div>
                ))}
              </div>
            )}

            <div className="flex items-center justify-between pt-1">
              <span className="text-sm font-medium text-slate-600">
                Total ({totalQuantity} tiket)
              </span>
              <span className="text-lg font-bold text-slate-900">
                {totalQuantity > 0 ? formatCurrency(totalAmount) : formatCurrency(0)}
              </span>
            </div>
          </div>

          <Button
            type="button"
            size="lg"
            className="w-full"
            disabled={!bookable || (isAuthenticated && totalQuantity === 0)}
            onClick={handleCheckoutClick}
          >
            <ShoppingBag className="h-4 w-4" />
            {isAuthenticated ? 'Pesan Tiket Sekarang' : 'Masuk untuk Membeli Tiket'}
          </Button>

          <p className="text-center text-xs text-slate-500">
            Pembayaran aman diproses melalui Midtrans.
          </p>
        </CardContent>
      </Card>

      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Konfirmasi Pemesanan Tiket</DialogTitle>
            <DialogDescription>
              Periksa kembali rincian pesanan Anda sebelum membuat tagihan.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-1">
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5">
              <p className="text-sm font-semibold text-slate-900">{event.title}</p>
              <p className="mt-1 text-xs text-slate-600">
                {formatDateRange(event.starts_at, event.ends_at)}
              </p>
              <p className="text-xs text-slate-500">
                {event.venue_name}, {event.city}
              </p>
            </div>

            <div className="divide-y divide-slate-100 rounded-lg border border-slate-200">
              {selectedItems.map((item) => (
                <div
                  key={item.ticketType.id}
                  className="flex items-center justify-between px-3.5 py-2.5 text-sm"
                >
                  <div>
                    <p className="font-medium text-slate-900">{item.ticketType.name}</p>
                    <p className="text-xs text-slate-500">
                      {formatCurrency(item.ticketType.price)} × {item.quantity}
                    </p>
                  </div>
                  <p className="font-semibold text-slate-900">{formatCurrency(item.subtotal)}</p>
                </div>
              ))}
              <div className="flex items-center justify-between bg-slate-50 px-3.5 py-3 text-sm font-bold text-slate-900">
                <span>Total Pembayaran</span>
                <span className="text-indigo-700">{formatCurrency(totalAmount)}</span>
              </div>
            </div>

            <div className="flex items-start gap-2.5 rounded-lg border border-blue-200 bg-blue-50 p-3 text-xs text-blue-900">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
              <p>
                {totalAmount === 0
                  ? 'Tiket gratis akan langsung dikonfirmasi dan tiket digital Anda langsung diterbitkan.'
                  : 'Setelah pesanan dibuat, Anda akan diarahkan ke halaman pembayaran Midtrans. Kuota tiket diamankan selama batas waktu pembayaran.'}
              </p>
            </div>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setConfirmOpen(false)}
              disabled={createOrderMutation.isPending}
            >
              Batal
            </Button>
            <Button
              type="button"
              onClick={handleConfirmOrder}
              isLoading={createOrderMutation.isPending}
            >
              <CheckCircle2 className="h-4 w-4" />
              {totalAmount === 0 ? 'Konfirmasi & Terbitkan Tiket' : 'Lanjutkan ke Pembayaran'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

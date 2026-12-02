import { useMemo, useState } from 'react';
import { AlertCircle, CheckCircle2, Info, Minus, Plus, ShoppingBag, Ticket } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { useCreateOrder } from '@/features/orders/hooks/useOrders';
import { formatCurrency, formatDateRange, isEventBookable } from '@/lib/utils';
import { useAuthStore } from '@/stores/authStore';
import type { EventItem } from '@/types/api';

interface TicketBookingPanelProps {
  event: EventItem;
}

const MAX_QTY_PER_TYPE = 10;

export function TicketBookingPanel({ event }: TicketBookingPanelProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const createOrderMutation = useCreateOrder();

  const [quantities, setQuantities] = useState<Record<number, number>>({});
  const [confirmOpen, setConfirmOpen] = useState(false);

  const ticketTypes = useMemo(() => event.ticket_types ?? [], [event.ticket_types]);
  const bookable = isEventBookable(event);

  const selectedItems = useMemo(
    () =>
      ticketTypes
        .map((tt) => ({
          ticketType: tt,
          quantity: quantities[tt.id] ?? 0,
          subtotal: (quantities[tt.id] ?? 0) * tt.price,
        }))
        .filter((row) => row.quantity > 0),
    [ticketTypes, quantities],
  );

  const totalQuantity = useMemo(
    () => selectedItems.reduce((sum, item) => sum + item.quantity, 0),
    [selectedItems],
  );

  const totalAmount = useMemo(
    () => selectedItems.reduce((sum, item) => sum + item.subtotal, 0),
    [selectedItems],
  );

  const updateQty = (ticketTypeId: number, nextQty: number, maxAvailable: number) => {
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
    createOrderMutation.mutate(
      {
        eventId: event.id,
        items: selectedItems.map((item) => ({
          ticket_type_id: item.ticketType.id,
          quantity: item.quantity,
        })),
      },
      {
        onSuccess: (res) => {
          setConfirmOpen(false);
          setQuantities({});
          navigate(`/dashboard/orders/${res.data.id}`);
        },
      },
    );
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
          {!bookable && (
            <div className="flex items-start gap-2.5 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>
                Pemesanan tiket tidak tersedia karena kuota habis atau event telah dimulai.
              </span>
            </div>
          )}

          {ticketTypes.length === 0 ? (
            <p className="text-sm text-slate-500">Belum ada jenis tiket untuk event ini.</p>
          ) : (
            <div className="space-y-3">
              {ticketTypes.map((tt) => {
                const available = Math.max(0, tt.available ?? tt.quota - tt.sold);
                const qty = quantities[tt.id] ?? 0;
                const soldOut = available <= 0;

                return (
                  <div
                    key={tt.id}
                    className="rounded-xl border border-slate-200 p-3.5 transition-colors hover:border-slate-300"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="font-semibold text-slate-900">{tt.name}</p>
                        {tt.description && (
                          <p className="mt-0.5 text-xs text-slate-500">{tt.description}</p>
                        )}
                      </div>
                      <p className="shrink-0 text-sm font-bold text-indigo-700">
                        {formatCurrency(tt.price)}
                      </p>
                    </div>

                    <div className="mt-3 flex items-center justify-between">
                      <span className="text-xs text-slate-500">
                        {soldOut ? (
                          <span className="font-medium text-red-600">Kuota habis</span>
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
                          disabled={!bookable || soldOut || qty <= 0}
                          onClick={() => updateQty(tt.id, qty - 1, available)}
                          aria-label={`Kurangi jumlah ${tt.name}`}
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </Button>
                        <span
                          className="w-6 text-center text-sm font-semibold tabular-nums text-slate-900"
                          data-testid={`ticket-qty-${tt.id}`}
                        >
                          {qty}
                        </span>
                        <Button
                          type="button"
                          variant="outline"
                          size="icon"
                          className="h-8 w-8"
                          disabled={
                            !bookable || soldOut || qty >= Math.min(available, MAX_QTY_PER_TYPE)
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
              <span className="text-lg font-bold text-slate-900" data-testid="booking-total">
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
            Pembayaran menggunakan transfer bank manual dengan verifikasi Admin.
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

            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Rincian Tiket
              </p>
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
            </div>

            <div className="flex items-start gap-2.5 rounded-lg border border-blue-200 bg-blue-50 p-3 text-xs text-blue-900">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
              <div className="space-y-1">
                <p className="font-semibold">Alur Pembayaran Manual</p>
                <p>
                  Setelah pesanan dibuat, kuota tiket akan diamankan selama 24 jam. Silakan unggah
                  bukti transfer bank manual pada halaman detail pesanan untuk diverifikasi Admin.
                </p>
              </div>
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
              Buat Pesanan
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

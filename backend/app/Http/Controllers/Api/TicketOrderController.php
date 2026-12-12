<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\OrderResource;
use App\Models\Event;
use App\Models\Order;
use App\Models\Ticket;
use App\Models\TicketType;
use App\Services\MidtransPaymentService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Throwable;

class TicketOrderController extends Controller
{
    public function store(Request $r, Event $event)
    {
        $d = $r->validate([
            'items' => 'required|array|min:1',
            'items.*.ticket_type_id' => 'required|integer|distinct|exists:ticket_types,id',
            'items.*.quantity' => 'required|integer|min:1|max:10',
        ]);

        if ($event->status !== 'approved' || ! $event->is_published || $event->starts_at->isPast()) {
            return response()->json(['message' => 'Event tidak tersedia untuk pemesanan.'], 422);
        }

        $order = DB::transaction(function () use ($r, $event, $d) {
            $total = 0;
            $lines = [];
            foreach ($d['items'] as $item) {
                $type = TicketType::where('id', $item['ticket_type_id'])
                    ->where('event_id', $event->id)
                    ->lockForUpdate()
                    ->firstOrFail();
                $qty = $item['quantity'];

                if ($type->sales_starts_at && now()->lt($type->sales_starts_at)) {
                    abort(422, 'Penjualan tiket '.$type->name.' belum dimulai.');
                }
                if ($type->sales_ends_at && now()->gt($type->sales_ends_at)) {
                    abort(422, 'Masa penjualan tiket '.$type->name.' telah berakhir.');
                }
                if ($type->quota - $type->sold < $qty) {
                    abort(422, 'Kuota tiket '.$type->name.' tidak mencukupi.');
                }

                $type->increment('sold', $qty);
                $subtotal = $type->price * $qty;
                $total += $subtotal;
                $lines[] = [$type, $qty, $subtotal];
            }

            $o = Order::create([
                'user_id' => $r->user()->id,
                'event_id' => $event->id,
                'order_code' => 'EVT-'.now()->format('Ymd').'-'.Str::upper(Str::random(8)),
                'total_amount' => $total,
                'status' => 'pending_payment',
                'expires_at' => now()->addHours(24),
            ]);

            foreach ($lines as [$type, $qty, $subtotal]) {
                $o->items()->create([
                    'ticket_type_id' => $type->id,
                    'ticket_name' => $type->name,
                    'quantity' => $qty,
                    'unit_price' => $type->price,
                    'subtotal' => $subtotal,
                ]);
            }

            return $o;
        });

        if ($order->total_amount === 0) {
            $paidOrder = app(MidtransPaymentService::class)->completeFreeOrder($order);

            return response()->json([
                'message' => 'Pesanan tiket gratis berhasil dikonfirmasi dan tiket telah diterbitkan.',
                'data' => new OrderResource($paidOrder),
            ], 201);
        }

        try {
            $payment = app(MidtransPaymentService::class)->createPayment($order);
        } catch (Throwable $e) {
            report($e);
            $this->releaseQuota($order, 'cancelled');

            return response()->json([
                'message' => 'Pesanan berhasil dibuat, tetapi pembayaran Midtrans gagal disiapkan. Silakan coba kembali.',
            ], 502);
        }

        return response()->json([
            'message' => 'Pesanan berhasil dibuat. Silakan lanjutkan pembayaran melalui Midtrans.',
            'data' => new OrderResource($order->fresh()->load('event', 'items')),
            'payment' => $payment,
        ], 201);
    }

    public function payOwn(Request $r, Order $order)
    {
        abort_unless($order->user_id === $r->user()->id, 404);

        try {
            $payment = app(MidtransPaymentService::class)->createPayment($order);
        } catch (Throwable $e) {
            return response()->json(['message' => $e->getMessage()], 422);
        }

        return response()->json(['message' => 'Halaman pembayaran siap.', 'payment' => $payment]);
    }

    public function syncStatus(Request $r, Order $order)
    {
        abort_unless($order->user_id === $r->user()->id, 404);

        try {
            $updated = app(MidtransPaymentService::class)->syncOrderStatus($order);
        } catch (Throwable $e) {
            report($e);

            return response()->json([
                'message' => 'Belum ada pembaruan transaksi dari Midtrans. Pastikan Anda sudah memilih metode pembayaran di Midtrans.',
            ], 422);
        }

        return response()->json([
            'message' => 'Status pembayaran berhasil diperbarui.',
            'data' => new OrderResource($updated),
        ]);
    }

    public function myOrders(Request $r)
    {
        return OrderResource::collection(
            Order::where('user_id', $r->user()->id)
                ->with('event', 'items', 'tickets')
                ->latest()
                ->paginate(12),
        );
    }

    public function showOwn(Request $r, Order $order)
    {
        abort_unless($order->user_id === $r->user()->id, 404);

        return new OrderResource($order->load('event', 'items', 'tickets'));
    }

    public function cancelOwn(Request $r, Order $order)
    {
        abort_unless($order->user_id === $r->user()->id, 404);
        if ($order->status !== 'pending_payment') {
            return response()->json(['message' => 'Pesanan tidak dapat dibatalkan pada status ini.'], 422);
        }
        $this->releaseQuota($order, 'cancelled');

        return response()->json(['message' => 'Pesanan dibatalkan dan kuota dikembalikan.']);
    }

    private function releaseQuota(Order $order, string $status): void
    {
        DB::transaction(function () use ($order, $status) {
            $o = Order::whereKey($order->id)->lockForUpdate()->firstOrFail();
            if ($o->status !== 'pending_payment') {
                return;
            }
            foreach ($o->items as $line) {
                $type = TicketType::whereKey($line->ticket_type_id)->lockForUpdate()->first();
                if ($type) {
                    $type->decrement('sold', min($type->sold, $line->quantity));
                }
            }
            $o->update(['status' => $status]);
        });
    }

    public function myTickets(Request $r)
    {
        $tickets = Ticket::where('user_id', $r->user()->id)
            ->with('event', 'ticketType', 'order')
            ->latest()
            ->paginate(20);

        return response()->json($tickets);
    }

    public function adminIndex(Request $r)
    {
        $q = Order::with('user', 'event', 'items', 'tickets')
            ->when($r->filled('status'), fn ($q) => $q->where('status', $r->status))
            ->latest();

        return OrderResource::collection($q->paginate(20));
    }

    public function adminShow(Order $order)
    {
        return new OrderResource($order->load('user', 'event', 'items', 'tickets'));
    }
}

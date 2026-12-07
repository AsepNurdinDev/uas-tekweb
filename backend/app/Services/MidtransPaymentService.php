<?php

namespace App\Services;

use App\Models\Order;
use App\Models\Ticket;
use App\Models\TicketType;
use Composer\CaBundle\CaBundle;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Midtrans\Config;
use Midtrans\Snap;
use RuntimeException;

class MidtransPaymentService
{
    private function configure(): void
    {
        Config::$serverKey = (string) config('services.midtrans.server_key');
        Config::$clientKey = (string) config('services.midtrans.client_key');
        Config::$isProduction = (bool) config('services.midtrans.is_production');
        Config::$isSanitized = true;
        Config::$is3ds = true;

        if (class_exists(CaBundle::class)) {
            Config::$curlOptions = [
                CURLOPT_HTTPHEADER => ['X-Client-App: CommunityEvent'],
                CURLOPT_CAINFO => CaBundle::getSystemCaRootBundlePath(),
            ];
        }

        if (config('services.midtrans.notification_url')) {
            Config::$overrideNotifUrl = config('services.midtrans.notification_url');
        }
    }

    public function createPayment(Order $order): array
    {
        if ($order->status !== 'pending_payment') {
            throw new RuntimeException('Pesanan ini tidak lagi menunggu pembayaran.');
        }

        if ($order->expires_at && $order->expires_at->isPast()) {
            throw new RuntimeException('Batas waktu pembayaran pesanan telah berakhir.');
        }

        if ($order->snap_redirect_url && $order->snap_token) {
            return [
                'token' => $order->snap_token,
                'redirect_url' => $order->snap_redirect_url,
            ];
        }

        $this->configure();

        $order->loadMissing(['user', 'event', 'items']);

        $items = $order->items->map(fn ($item) => [
            'id' => (string) $item->ticket_type_id,
            'price' => (int) $item->unit_price,
            'quantity' => (int) $item->quantity,
            'name' => Str::limit($item->ticket_name, 50, ''),
        ])->all();

        $params = [
            'transaction_details' => [
                'order_id' => $order->order_code,
                'gross_amount' => (int) $order->total_amount,
            ],
            'item_details' => $items,
            'customer_details' => [
                'first_name' => $order->user->name,
                'email' => $order->user->email,
            ],
            'expiry' => [
                'start_time' => now()->format('Y-m-d H:i:s O'),
                'unit' => 'hour',
                'duration' => 24,
            ],
        ];

        if (config('services.midtrans.finish_url')) {
            $params['callbacks'] = ['finish' => config('services.midtrans.finish_url')];
        }

        $transaction = Snap::createTransaction($params);

        $order->update([
            'payment_gateway' => 'midtrans',
            'snap_token' => $transaction->token,
            'snap_redirect_url' => $transaction->redirect_url,
        ]);

        return [
            'token' => $transaction->token,
            'redirect_url' => $transaction->redirect_url,
        ];
    }

    public function handleNotification(array $payload): void
    {
        $serverKey = (string) config('services.midtrans.server_key');
        $orderCode = (string) ($payload['order_id'] ?? '');
        $statusCode = (string) ($payload['status_code'] ?? '');
        $grossAmount = (string) ($payload['gross_amount'] ?? '');
        $signature = (string) ($payload['signature_key'] ?? '');

        if ($serverKey === '' || $orderCode === '' || $statusCode === '' || $grossAmount === '' || $signature === '') {
            throw new RuntimeException('Notifikasi pembayaran tidak lengkap.');
        }

        $expected = hash('sha512', $orderCode.$statusCode.$grossAmount.$serverKey);
        if (! hash_equals($expected, $signature)) {
            throw new RuntimeException('Signature notifikasi Midtrans tidak valid.');
        }

        DB::transaction(function () use ($payload, $orderCode, $grossAmount) {
            $order = Order::where('order_code', $orderCode)->lockForUpdate()->firstOrFail();

            if ((int) round((float) $grossAmount) !== (int) $order->total_amount) {
                throw new RuntimeException('Nominal notifikasi tidak sesuai dengan pesanan.');
            }

            $status = (string) ($payload['transaction_status'] ?? '');
            $fraud = (string) ($payload['fraud_status'] ?? '');
            $transactionId = $payload['transaction_id'] ?? null;
            $paymentType = $payload['payment_type'] ?? null;

            $order->update([
                'payment_transaction_id' => $transactionId,
                'payment_type' => $paymentType,
            ]);

            if ($status === 'settlement' || ($status === 'capture' && $fraud === 'accept')) {
                $this->markAsPaid($order);
                return;
            }

            if (in_array($status, ['expire', 'cancel', 'deny'], true)) {
                $this->releaseOrderQuota($order, $status === 'expire' ? 'expired' : 'cancelled');
                return;
            }

            if ($status === 'refund' || $status === 'partial_refund') {
                $order->update(['status' => 'refunded']);
            }
        });
    }

    private function markAsPaid(Order $order): void
    {
        if ($order->status === 'paid') {
            return;
        }

        if (! in_array($order->status, ['pending_payment', 'pending_verification'], true)) {
            return;
        }

        $order->update([
            'status' => 'paid',
            'paid_at' => now(),
            'admin_note' => null,
        ]);

        foreach ($order->items as $line) {
            for ($i = 0; $i < $line->quantity; $i++) {
                Ticket::firstOrCreate(
                    [
                        'order_id' => $order->id,
                        'ticket_type_id' => $line->ticket_type_id,
                        'ticket_code' => 'TKT-'.Str::upper(Str::random(12)),
                    ],
                    [
                        'user_id' => $order->user_id,
                        'event_id' => $order->event_id,
                        'status' => 'valid',
                    ],
                );
            }
        }
    }

    private function releaseOrderQuota(Order $order, string $newStatus): void
    {
        if (! in_array($order->status, ['pending_payment', 'pending_verification'], true)) {
            return;
        }

        foreach ($order->items as $line) {
            $type = TicketType::whereKey($line->ticket_type_id)->lockForUpdate()->first();
            if ($type) {
                $type->decrement('sold', min($type->sold, $line->quantity));
            }
        }

        $order->update(['status' => $newStatus]);
    }
}

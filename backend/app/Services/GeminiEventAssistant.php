<?php

namespace App\Services;

use App\Models\Category;
use App\Models\Event;
use Composer\CaBundle\CaBundle;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\Client\Response;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use RuntimeException;

class GeminiEventAssistant
{
    /** Total waktu maksimum (detik) untuk seluruh percobaan, harus < timeout nginx/axios. */
    private const TOTAL_BUDGET_SECONDS = 50;

    /**
     * Send a user message to Google Gemini with live public event & category database context.
     * Personal user data (users, orders, tickets) is never read or sent to the AI.
     *
     * Model utama dicoba lebih dulu; bila timeout, 429, atau 5xx, model cadangan
     * (GEMINI_FALLBACK_MODELS) dicoba secara berurutan.
     *
     * @param  array<int, array{role: string, content: string}>  $history
     * @return array{reply: string, model: string, context_summary: array{published_events: int, active_categories: int}}
     */
    public function chat(string $message, array $history = []): array
    {
        $apiKey = trim((string) config('services.gemini.api_key'));

        if ($apiKey === '') {
            throw new RuntimeException(
                'GEMINI_API_KEY belum dikonfigurasi di file .env (root project). Tambahkan API key Gemini terlebih dahulu.',
                503,
            );
        }

        [$contextText, $summary] = $this->buildPublicEventContext();

        $contents = [];
        foreach (array_slice($history, -10) as $turn) {
            $role = ($turn['role'] ?? '') === 'assistant' ? 'model' : 'user';
            $text = trim((string) ($turn['content'] ?? ''));
            if ($text === '') {
                continue;
            }
            $contents[] = [
                'role' => $role,
                'parts' => [['text' => $text]],
            ];
        }

        $contents[] = [
            'role' => 'user',
            'parts' => [['text' => trim($message)]],
        ];

        $payload = [
            'system_instruction' => [
                'parts' => [
                    ['text' => $this->buildSystemInstruction($contextText)],
                ],
            ],
            'contents' => $contents,
            'generationConfig' => [
                'maxOutputTokens' => 4096,
            ],
        ];

        $thinkingLevel = trim((string) config('services.gemini.thinking_level'));
        if ($thinkingLevel !== '') {
            $payload['generationConfig']['thinkingConfig'] = ['thinkingLevel' => $thinkingLevel];
        }

        $deadline = microtime(true) + self::TOTAL_BUDGET_SECONDS;
        $lastError = null;

        foreach ($this->candidateModels() as $model) {
            $remaining = (int) floor($deadline - microtime(true));
            if ($remaining < 3) {
                break;
            }

            $attemptTimeout = min((int) config('services.gemini.timeout', 30), $remaining);

            try {
                $response = $this->request($apiKey, $model, $payload, $attemptTimeout);

                // Beberapa model menolak thinkingConfig: ulangi sekali tanpa field tsb.
                if ($response->status() === 400 && isset($payload['generationConfig']['thinkingConfig'])) {
                    $withoutThinking = $payload;
                    unset($withoutThinking['generationConfig']['thinkingConfig']);
                    $response = $this->request($apiKey, $model, $withoutThinking, $attemptTimeout);
                }
            } catch (ConnectionException $e) {
                Log::warning('Gemini connection/timeout error', ['model' => $model, 'error' => $e->getMessage()]);
                $lastError = new RuntimeException(
                    'Layanan AI tidak merespons tepat waktu. Silakan coba lagi beberapa saat lagi.',
                    503,
                );

                continue;
            }

            if ($response->successful()) {
                $reply = $this->extractReply($response);

                if ($reply !== '') {
                    return [
                        'reply' => $reply,
                        'model' => $model,
                        'context_summary' => $summary,
                    ];
                }

                Log::warning('Gemini returned an empty reply', [
                    'model' => $model,
                    'finishReason' => $response->json('candidates.0.finishReason'),
                ]);
                $lastError = new RuntimeException(
                    'Asisten AI tidak dapat menghasilkan jawaban untuk pertanyaan tersebut. Coba ubah kalimat pertanyaan Anda.',
                    502,
                );

                continue;
            }

            $status = $response->status();
            Log::warning('Gemini API error', [
                'model' => $model,
                'status' => $status,
                'message' => (string) $response->json('error.message', ''),
            ]);

            if ($status === 429) {
                $lastError = new RuntimeException(
                    'Kuota permintaan layanan AI sedang penuh. Silakan coba lagi beberapa saat lagi.',
                    429,
                );

                continue;
            }

            if ($status === 401 || $status === 403) {
                // API key salah/dibatasi: model cadangan tidak akan membantu.
                throw new RuntimeException(
                    'API key Gemini ditolak. Periksa GEMINI_API_KEY di file .env.',
                    502,
                );
            }

            if ($status === 400 || $status === 404) {
                $lastError = new RuntimeException(
                    "Konfigurasi Gemini tidak valid atau model '{$model}' tidak ditemukan. Periksa GEMINI_MODEL di file .env.",
                    502,
                );

                continue;
            }

            $lastError = new RuntimeException(
                'Layanan AI sedang sibuk. Silakan coba lagi beberapa saat lagi.',
                503,
            );
        }

        throw $lastError ?? new RuntimeException(
            'Layanan AI tidak merespons tepat waktu. Silakan coba lagi beberapa saat lagi.',
            503,
        );
    }

    /**
     * @return array<int, string> model utama diikuti model cadangan (tanpa duplikat)
     */
    private function candidateModels(): array
    {
        $primary = trim((string) config('services.gemini.model')) ?: 'gemini-3.8-flash';
        $fallbacks = array_map('trim', explode(',', (string) config('services.gemini.fallback_models')));

        return array_values(array_unique(array_filter([$primary, ...$fallbacks])));
    }

    private function request(string $apiKey, string $model, array $payload, int $timeout): Response
    {
        $endpoint = sprintf(
            'https://generativelanguage.googleapis.com/v1beta/models/%s:generateContent',
            rawurlencode($model),
        );

        $http = Http::timeout($timeout)
            ->connectTimeout(8)
            ->withOptions(['force_ip_resolve' => 'v4'])
            ->withHeaders([
                'x-goog-api-key' => $apiKey,
                'Content-Type' => 'application/json',
            ]);

        if (class_exists(CaBundle::class)) {
            $http = $http->withOptions([
                'verify' => CaBundle::getSystemCaRootBundlePath(),
            ]);
        }

        return $http->post($endpoint, $payload);
    }

    private function extractReply(Response $response): string
    {
        $parts = $response->json('candidates.0.content.parts', []);

        return trim(collect($parts)
            ->reject(fn ($part) => is_array($part) && ! empty($part['thought']))
            ->pluck('text')
            ->filter(fn ($text) => is_string($text) && trim($text) !== '')
            ->implode("\n"));
    }

    /**
     * Build a live, read-only snapshot of public events and categories only.
     *
     * @return array{0: string, 1: array{published_events: int, active_categories: int}}
     */
    private function buildPublicEventContext(): array
    {
        $categories = Category::where('is_active', true)
            ->orderBy('name')
            ->get(['id', 'name', 'description']);

        $events = Event::publiclyVisible()
            ->with(['category:id,name', 'ticketTypes:id,event_id,name,description,price,quota,sold'])
            ->orderBy('starts_at')
            ->limit(50)
            ->get([
                'id',
                'category_id',
                'title',
                'slug',
                'description',
                'venue_name',
                'address',
                'city',
                'starts_at',
                'ends_at',
                'organizer_name',
                'organizer_contact',
                'status',
                'is_published',
            ]);

        $lines = [];
        $lines[] = 'WAKTU SERVER SAAT INI: '.now()->format('Y-m-d H:i').' (UTC)';
        $lines[] = '';
        $lines[] = '=== KATEGORI EVENT AKTIF ('.$categories->count().') ===';
        if ($categories->isEmpty()) {
            $lines[] = '- Belum ada kategori aktif di database.';
        } else {
            foreach ($categories as $cat) {
                $desc = $cat->description ? ' — '.$cat->description : '';
                $lines[] = "- {$cat->name}{$desc}";
            }
        }

        $lines[] = '';
        $lines[] = '=== DAFTAR EVENT TERPUBLIKASI SAAT INI ('.$events->count().') ===';
        if ($events->isEmpty()) {
            $lines[] = '- Saat ini belum ada event yang berstatus disetujui dan dipublikasikan.';
        } else {
            foreach ($events as $idx => $event) {
                $num = $idx + 1;
                $categoryName = $event->category?->name ?? 'Tanpa Kategori';
                $start = $event->starts_at?->format('d M Y H:i') ?? '-';
                $end = $event->ends_at?->format('d M Y H:i') ?? '-';
                $shortDesc = mb_strimwidth(preg_replace('/\s+/', ' ', (string) $event->description), 0, 220, '...');

                $ticketSummary = $event->ticketTypes->map(function ($tt) {
                    $price = $tt->price === 0
                        ? 'Gratis'
                        : 'Rp '.number_format($tt->price, 0, ',', '.');
                    $available = max(0, $tt->quota - $tt->sold);

                    return "{$tt->name} ({$price}, sisa {$available}/{$tt->quota})";
                })->implode('; ');

                $lines[] = "{$num}. {$event->title} [Kategori: {$categoryName}]";
                $lines[] = "   - Deskripsi: {$shortDesc}";
                $lines[] = "   - Waktu: {$start} s/d {$end}";
                $lines[] = "   - Lokasi: {$event->venue_name}, {$event->address}, {$event->city}";
                $lines[] = "   - Penyelenggara: {$event->organizer_name}".($event->organizer_contact ? " ({$event->organizer_contact})" : '');
                $lines[] = '   - Tiket: '.($ticketSummary !== '' ? $ticketSummary : 'Belum ada tiket');
                $lines[] = "   - Halaman Detail: /events/{$event->slug}";
            }
        }

        return [
            implode("\n", $lines),
            [
                'published_events' => $events->count(),
                'active_categories' => $categories->count(),
            ],
        ];
    }

    private function buildSystemInstruction(string $databaseContext): string
    {
        return <<<PROMPT
Anda adalah "Asisten Event AI" untuk platform "Community Event — Sistem Informasi Event Berbasis Komunitas".

ATURAN WAJIB:
1. Jawab selalu dalam Bahasa Indonesia yang ramah, jelas, ringkas, dan terstruktur. Gunakan teks biasa yang rapi (poin angka atau strip `-`) tanpa heading markdown `###`, garis `---`, atau tanda bintang `**` agar nyaman dibaca di jendela chat.
2. Gunakan HANYA data event dan kategori publik real-time dari DATABASE di bawah ini saat menjawab pertanyaan tentang daftar event, jadwal, lokasi, deskripsi, harga, kuota, atau kategori.
3. JANGAN pernah mengarang event, jadwal, harga, kuota, kode tiket, atau nomor rekening bank yang tidak ada di data. Jika event yang dicari tidak ada, sampaikan dengan jujur.
4. Anda TIDAK memiliki akses ke data pribadi pengguna (akun, email, pesanan pribadi, atau tiket pribadi). Jika pengguna menanyakan status pesanan, pengajuan event pribadi, atau tiket pribadinya, arahkan pengguna untuk mengeceknya langsung di menu Akun Saya (/user/bookings, /user/my-events, atau /user/my-tickets).
5. Alur resmi platform yang perlu Anda pahami:
   - Pengunjung dapat melihat event tanpa login, tetapi wajib login untuk memesan tiket atau mengajukan event.
   - Pemesanan tiket berbayar dibayar langsung secara online melalui Midtrans (dengan batas pembayaran 24 jam) dan tiket digital otomatis terbit setelah pembayaran lunas; tiket gratis langsung terbit otomatis.
   - Pengajuan event oleh User berstatus "pending" dan perlu disetujui Admin sebelum tampil di halaman publik.

DATA EVENT PUBLIK REAL-TIME:
{$databaseContext}
PROMPT;
    }
}

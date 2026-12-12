<?php

namespace App\Services;

use App\Models\Category;
use App\Models\Event;
use Composer\CaBundle\CaBundle;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Support\Facades\Http;
use RuntimeException;

class GeminiEventAssistant
{
    /**
     * Send a user message to Google Gemini with live public event & category database context.
     * Personal user data (users, orders, tickets) is never read or sent to the AI.
     *
     * @param  array<int, array{role: string, content: string}>  $history
     * @return array{reply: string, model: string, context_summary: array{published_events: int, active_categories: int}}
     */
    public function chat(string $message, array $history = []): array
    {
        $apiKey = trim((string) config('services.gemini.api_key'));
        $model = trim((string) config('services.gemini.model')) ?: 'gemini-3.5-flash';

        if ($apiKey === '') {
            throw new RuntimeException(
                'GEMINI_API_KEY belum dikonfigurasi di backend/.env. Tambahkan API key Gemini terlebih dahulu.',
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

        $endpoint = sprintf(
            'https://generativelanguage.googleapis.com/v1beta/models/%s:generateContent',
            rawurlencode($model),
        );

        try {
            $http = Http::timeout(25)->withHeaders([
                'x-goog-api-key' => $apiKey,
                'Content-Type' => 'application/json',
            ]);

            if (class_exists(CaBundle::class)) {
                $http = $http->withOptions([
                    'verify' => CaBundle::getSystemCaRootBundlePath(),
                ]);
            }

            $response = $http->post($endpoint, [
                    'system_instruction' => [
                        'parts' => [
                            ['text' => $this->buildSystemInstruction($contextText)],
                        ],
                    ],
                    'contents' => $contents,
                    'generationConfig' => [
                        'temperature' => 0.4,
                        'maxOutputTokens' => 4096,
                    ],
                ]);
        } catch (ConnectionException) {
            throw new RuntimeException(
                'Tidak dapat terhubung ke layanan Google Gemini. Periksa koneksi internet server backend.',
                503,
            );
        }

        if ($response->status() === 429) {
            throw new RuntimeException(
                'Kuota permintaan Gemini API sedang penuh (rate limit). Silakan coba lagi beberapa saat lagi.',
                429,
            );
        }

        if ($response->failed()) {
            $apiMessage = (string) $response->json('error.message', '');
            if ($response->status() === 400 || $response->status() === 403 || $response->status() === 404) {
                throw new RuntimeException(
                    'Konfigurasi Gemini API tidak valid, model tidak ditemukan, atau API key ditolak. Periksa GEMINI_API_KEY dan GEMINI_MODEL di backend/.env.',
                    502,
                );
            }

            throw new RuntimeException(
                $apiMessage !== ''
                    ? 'Layanan Gemini API mengalami kendala. Silakan coba lagi.'
                    : 'Gagal mendapatkan respons dari Gemini API.',
                502,
            );
        }

        $parts = $response->json('candidates.0.content.parts', []);
        $reply = collect($parts)
            ->reject(fn ($part) => is_array($part) && ! empty($part['thought']))
            ->pluck('text')
            ->filter(fn ($text) => is_string($text) && trim($text) !== '')
            ->implode("\n");

        if ($reply === '') {
            throw new RuntimeException(
                'Asisten AI tidak dapat menghasilkan jawaban untuk pertanyaan tersebut. Coba ubah kalimat pertanyaan Anda.',
                502,
            );
        }

        return [
            'reply' => trim($reply),
            'model' => $model,
            'context_summary' => $summary,
        ];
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

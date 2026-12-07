<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\EventResource;
use App\Models\Event;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class EventController extends Controller
{
    private function rules(): array
    {
        return [
            'category_id' => 'required|exists:categories,id',
            'title' => 'required|string|max:180',
            'description' => 'required|string',
            'poster' => 'nullable|image|mimes:jpg,jpeg,png,webp|max:5120',
            'venue_name' => 'required|string|max:180',
            'address' => 'required|string|max:500',
            'city' => 'required|string|max:100',
            'starts_at' => 'required|date|after:now',
            'ends_at' => 'required|date|after:starts_at',
            'organizer_name' => 'required|string|max:150',
            'organizer_contact' => 'nullable|string|max:100',
            'ticket_types' => 'required|array|min:1',
            'ticket_types.*.name' => 'required|string|max:100',
            'ticket_types.*.description' => 'nullable|string',
            'ticket_types.*.price' => 'required|integer|min:0',
            'ticket_types.*.quota' => 'required|integer|min:1',
            'ticket_types.*.sales_starts_at' => 'nullable|date',
            'ticket_types.*.sales_ends_at' => 'nullable|date',
        ];
    }

    private function validateTicketSalePeriods(array $types, $eventStartsAt, bool $indexed = true): void
    {
        $eventStart = $eventStartsAt ? Carbon::parse($eventStartsAt) : null;

        foreach ($types as $idx => $type) {
            $prefix = $indexed ? "ticket_types.{$idx}." : '';
            $saleStart = ! empty($type['sales_starts_at']) ? Carbon::parse($type['sales_starts_at']) : null;
            $saleEnd = ! empty($type['sales_ends_at']) ? Carbon::parse($type['sales_ends_at']) : null;

            if ($saleStart && $saleEnd && $saleEnd->lte($saleStart)) {
                throw ValidationException::withMessages([
                    "{$prefix}sales_ends_at" => ['Waktu berakhir penjualan tiket harus setelah waktu mulai penjualan.'],
                ]);
            }

            if ($saleStart && $eventStart && $saleStart->gt($eventStart)) {
                throw ValidationException::withMessages([
                    "{$prefix}sales_starts_at" => ['Waktu mulai penjualan tiket tidak boleh melewati waktu mulai event.'],
                ]);
            }

            if ($saleEnd && $eventStart && $saleEnd->gt($eventStart)) {
                throw ValidationException::withMessages([
                    "{$prefix}sales_ends_at" => ['Masa berlaku penjualan tiket tidak boleh melewati waktu mulai event.'],
                ]);
            }
        }
    }

    private function generateUniqueSlug(string $title, ?int $ignoreEventId = null): string
    {
        $base = Str::slug($title);
        if ($base === '') {
            $base = 'event';
        }
        $slug = $base;
        $counter = 2;

        while (
            Event::where('slug', $slug)
                ->when($ignoreEventId, fn ($q) => $q->where('id', '!=', $ignoreEventId))
                ->exists()
        ) {
            $slug = "{$base}-{$counter}";
            $counter++;
        }

        return $slug;
    }

    private function persist(Request $r, Event $event, bool $admin = false)
    {
        $d = $r->validate($this->rules());
        $types = $d['ticket_types'];
        $this->validateTicketSalePeriods($types, $d['starts_at']);
        $poster = $r->file('poster')?->store('event-posters', 'public');
        unset($d['ticket_types'],$d['poster']);
        $d['slug'] = $this->generateUniqueSlug($d['title']);
        if ($poster) {
            $d['poster_path'] = $poster;
        }if (! $admin) {
            $d['user_id'] = $r->user()->id;
            $d['status'] = 'pending';
            $d['is_published'] = false;
        } else {
            $d['user_id'] = $r->user()->id;
            $d['status'] = 'approved';
            $d['is_published'] = true;
            $d['approved_by'] = $r->user()->id;
            $d['approved_at'] = now();
        }DB::transaction(function () use ($event, $d, $types) {
            $event->fill($d);
            $event->save();
            foreach ($types as $t) {
                $event->ticketTypes()->create($t);
            }
        });

        return $event->load('category', 'ticketTypes');
    }

    public function index(Request $r)
    {
        $q = Event::publiclyVisible()->with(['category', 'ticketTypes'])->when($r->filled('category_id'), fn ($q) => $q->where('category_id', $r->integer('category_id')))->when($r->filled('city'), fn ($q) => $q->where('city', 'like', '%'.$r->city.'%'))->when($r->filled('date'), fn ($q) => $q->whereDate('starts_at', $r->date))->when($r->filled('search'), fn ($q) => $q->where(fn ($x) => $x->where('title', 'like', '%'.$r->search.'%')->orWhere('description', 'like', '%'.$r->search.'%')))->orderBy('starts_at');

        return EventResource::collection($q->paginate(12));
    }

    public function show(Event $event)
    {
        abort_unless($event->status === 'approved' && $event->is_published, 404);

        return new EventResource($event->load('category', 'ticketTypes'));
    }

    public function store(Request $r)
    {
        $e = $this->persist($r, new Event, false);

        return response()->json(['message' => 'Pengajuan event berhasil dikirim dan menunggu persetujuan Admin.', 'data' => new EventResource($e)], 201);
    }

    public function myEvents(Request $r)
    {
        return EventResource::collection(Event::where('user_id', $r->user()->id)->with('category', 'ticketTypes')->latest()->paginate(12));
    }

    public function myEventShow(Request $r, Event $event)
    {
        abort_unless($event->user_id === $r->user()->id, 404);

        return new EventResource($event->load('category', 'ticketTypes'));
    }

    public function updateOwn(Request $r, Event $event)
    {
        abort_unless($event->user_id === $r->user()->id, 404);
        if (! in_array($event->status, ['pending', 'rejected', 'approved'])) {
            return response()->json(['message' => 'Event dengan status ini tidak dapat diubah.'], 422);
        }
        $d = $r->validate(array_merge($this->rules(), [
            'ticket_types' => 'sometimes|array|min:1',
            'ticket_types.*.id' => 'nullable|integer',
        ]));
        $types = $d['ticket_types'] ?? null;
        if ($types !== null) {
            $this->validateTicketSalePeriods($types, $d['starts_at']);
        }
        $poster = $r->file('poster')?->store('event-posters', 'public');
        unset($d['ticket_types'], $d['poster']);
        if ($poster) {
            $d['poster_path'] = $poster;
        }
        $d['slug'] = $this->generateUniqueSlug($d['title'], $event->id);
        $d['status'] = 'pending';
        $d['is_published'] = false;
        $d['admin_note'] = null;

        DB::transaction(function () use ($event, $d, $types) {
            $event->update($d);
            if ($types !== null) {
                $existing = $event->ticketTypes()->get()->keyBy('id');
                $submittedIds = collect($types)->pluck('id')->filter()->map(fn ($id) => (int) $id)->all();

                foreach ($existing as $existingId => $tt) {
                    if (! in_array((int) $existingId, $submittedIds, true)) {
                        $hasHistory = $tt->sold > 0
                            || DB::table('order_items')->where('ticket_type_id', $existingId)->exists()
                            || DB::table('tickets')->where('ticket_type_id', $existingId)->exists();
                        if ($hasHistory) {
                            throw ValidationException::withMessages([
                                'ticket_types' => ["Jenis tiket \"{$tt->name}\" sudah memiliki riwayat pesanan dan tidak dapat dihapus."],
                            ]);
                        }
                    }
                }

                foreach ($types as $t) {
                    $ttId = isset($t['id']) ? (int) $t['id'] : null;
                    $payload = [
                        'name' => $t['name'],
                        'description' => $t['description'] ?? null,
                        'price' => $t['price'],
                        'quota' => $t['quota'],
                        'sales_starts_at' => $t['sales_starts_at'] ?? null,
                        'sales_ends_at' => $t['sales_ends_at'] ?? null,
                    ];
                    if ($ttId && $existing->has($ttId)) {
                        $tt = $existing->get($ttId);
                        if ($payload['quota'] < $tt->sold) {
                            throw ValidationException::withMessages([
                                'ticket_types' => ["Kuota tiket \"{$tt->name}\" tidak boleh lebih kecil dari jumlah terjual ({$tt->sold})."],
                            ]);
                        }
                        $tt->update($payload);
                    } else {
                        $event->ticketTypes()->create($payload);
                    }
                }

                foreach ($existing as $existingId => $tt) {
                    if (! in_array((int) $existingId, $submittedIds, true)) {
                        $tt->delete();
                    }
                }
            }
        });

        return response()->json(['message' => 'Perubahan event dikirim dan menunggu persetujuan Admin.', 'data' => new EventResource($event->fresh()->load('category', 'ticketTypes'))]);
    }

    public function destroyOwn(Request $r, Event $event)
    {
        abort_unless($event->user_id === $r->user()->id, 404);
        if (! in_array($event->status, ['pending', 'rejected'])) {
            return response()->json(['message' => 'Hanya pengajuan berstatus pending atau ditolak yang dapat dihapus sendiri. Hubungi Admin untuk event yang sudah disetujui.'], 422);
        }
        if ($event->orders()->exists()) {
            return response()->json(['message' => 'Event sudah memiliki riwayat pesanan dan tidak dapat dihapus.'], 422);
        }
        $event->delete();

        return response()->json(['message' => 'Pengajuan dihapus.']);
    }

    public function submissions()
    {
        return EventResource::collection(Event::where('status', 'pending')->with('category', 'ticketTypes', 'user')->latest()->paginate(15));
    }

    public function adminIndex(Request $r)
    {
        $q = Event::with('category', 'ticketTypes', 'user')->when($r->filled('status'), fn ($q) => $q->where('status', $r->status))->latest();

        return EventResource::collection($q->paginate(15));
    }

    public function adminShow(Event $event)
    {
        return new EventResource($event->load('category', 'ticketTypes', 'user'));
    }

    public function adminStore(Request $r)
    {
        $e = $this->persist($r, new Event, true);

        return response()->json(['message' => 'Event berhasil dibuat dan langsung dipublikasikan.', 'data' => new EventResource($e)], 201);
    }

    public function adminDestroy(Event $event)
    {
        if ($event->orders()->exists()) {
            return response()->json(['message' => 'Event tidak dapat dihapus karena sudah memiliki riwayat pesanan tiket. Ubah status menjadi Dibatalkan jika acara batal.'], 422);
        }
        $event->delete();

        return response()->json(['message' => 'Event dihapus.']);
    }

    public function approve(Request $r, Event $event)
    {
        if ($event->status !== 'pending') {
            return response()->json(['message' => 'Hanya pengajuan pending yang dapat disetujui.'], 422);
        }$event->update(['status' => 'approved', 'is_published' => true, 'approved_by' => $r->user()->id, 'approved_at' => now(), 'admin_note' => null]);

        return response()->json(['message' => 'Event disetujui dan dipublikasikan.', 'data' => new EventResource($event->fresh())]);
    }

    public function reject(Request $r, Event $event)
    {
        $d = $r->validate(['reason' => 'required|string|max:1000']);
        if ($event->status !== 'pending') {
            return response()->json(['message' => 'Hanya pengajuan pending yang dapat ditolak.'], 422);
        }$event->update(['status' => 'rejected', 'is_published' => false, 'admin_note' => $d['reason']]);

        return response()->json(['message' => 'Pengajuan ditolak.', 'data' => new EventResource($event->fresh())]);
    }
}

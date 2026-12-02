<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\EventResource;
use App\Models\Event;
use App\Models\TicketType;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class EventController extends Controller
{
    private function rules(): array
    {
        return ['category_id' => 'required|exists:categories,id', 'title' => 'required|string|max:180', 'description' => 'required|string', 'poster' => 'nullable|image|mimes:jpg,jpeg,png,webp|max:5120', 'venue_name' => 'required|string|max:180', 'address' => 'required|string|max:500', 'city' => 'required|string|max:100', 'starts_at' => 'required|date|after:now', 'ends_at' => 'required|date|after:starts_at', 'organizer_name' => 'required|string|max:150', 'organizer_contact' => 'nullable|string|max:100', 'ticket_types' => 'required|array|min:1', 'ticket_types.*.name' => 'required|string|max:100', 'ticket_types.*.description' => 'nullable|string', 'ticket_types.*.price' => 'required|integer|min:0', 'ticket_types.*.quota' => 'required|integer|min:1'];
    }

    private function persist(Request $r, Event $event, bool $admin = false)
    {
        $d = $r->validate($this->rules());
        $poster = $r->file('poster')?->store('event-posters', 'public');
        $types = $d['ticket_types'];
        unset($d['ticket_types'],$d['poster']);
        $d['slug'] = Str::slug($d['title']).'-'.Str::lower(Str::random(6));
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
        if (! in_array($event->status, ['pending', 'rejected'])) {
            return response()->json(['message' => 'Event yang sudah disetujui tidak dapat diubah melalui pengajuan ini. Hubungi Admin untuk perubahan.'], 422);
        }$d = $r->validate(array_merge($this->rules(), ['ticket_types' => 'sometimes|array|min:1']));
        $poster = $r->file('poster')?->store('event-posters', 'public');
        $types = $d['ticket_types'] ?? null;
        unset($d['ticket_types'],$d['poster']);
        if ($poster) {
            $d['poster_path'] = $poster;
        }$d['status'] = 'pending';
        $d['is_published'] = false;
        $d['admin_note'] = null;
        DB::transaction(function () use ($event, $d, $types) {
            $event->update($d);
            if ($types !== null) {
                $event->ticketTypes()->delete();
                foreach ($types as $t) {
                    $event->ticketTypes()->create($t);
                }
            }
        });

        return response()->json(['message' => 'Pengajuan diperbarui dan dikirim ulang.', 'data' => new EventResource($event->fresh()->load('category', 'ticketTypes'))]);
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

    public function adminUpdate(Request $r, Event $event)
    {
        $d = $r->validate(['category_id' => 'sometimes|required|exists:categories,id', 'title' => 'sometimes|required|string|max:180', 'description' => 'sometimes|required|string', 'poster' => 'nullable|image|mimes:jpg,jpeg,png,webp|max:5120', 'venue_name' => 'sometimes|required|string|max:180', 'address' => 'sometimes|required|string|max:500', 'city' => 'sometimes|required|string|max:100', 'starts_at' => 'sometimes|required|date', 'ends_at' => 'sometimes|required|date|after:starts_at', 'organizer_name' => 'sometimes|required|string|max:150', 'organizer_contact' => 'nullable|string|max:100', 'is_published' => 'sometimes|boolean', 'status' => 'sometimes|in:approved,cancelled,completed']);
        if ($r->file('poster')) {
            $d['poster_path'] = $r->file('poster')->store('event-posters', 'public');
        }unset($d['poster']);
        $event->update($d);

        return response()->json(['message' => 'Event diperbarui.', 'data' => new EventResource($event->fresh()->load('category', 'ticketTypes'))]);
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

    public function addTicketType(Request $r, Event $event)
    {
        $d = $r->validate(['name' => 'required|string|max:100', 'description' => 'nullable|string', 'price' => 'required|integer|min:0', 'quota' => 'required|integer|min:1']);
        $t = $event->ticketTypes()->create($d);

        return response()->json(['message' => 'Jenis tiket ditambahkan.', 'data' => $t], 201);
    }

    public function updateTicketType(Request $r, TicketType $ticketType)
    {
        $d = $r->validate(['name' => 'sometimes|required|string|max:100', 'description' => 'nullable|string', 'price' => 'sometimes|required|integer|min:0', 'quota' => 'sometimes|required|integer|min:1']);
        if (isset($d['quota']) && $d['quota'] < $ticketType->sold) {
            return response()->json(['message' => 'Kuota tidak boleh lebih kecil dari tiket terjual/terpesan.'], 422);
        }$ticketType->update($d);

        return response()->json(['message' => 'Jenis tiket diperbarui.', 'data' => $ticketType]);
    }

    public function deleteTicketType(TicketType $ticketType)
    {
        if ($ticketType->sold > 0) {
            return response()->json(['message' => 'Jenis tiket sudah memiliki pesanan dan tidak dapat dihapus.'],422);
        }$ticketType->delete();

        return response()->json(['message' => 'Jenis tiket dihapus.']);
    }
}

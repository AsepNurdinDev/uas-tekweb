<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class EventResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'title' => $this->title,
            'slug' => $this->slug,
            'description' => $this->description,
            'poster_url' => $this->poster_path ? url('storage/'.$this->poster_path) : null,
            'venue_name' => $this->venue_name,
            'address' => $this->address,
            'city' => $this->city,
            'starts_at' => $this->starts_at?->toISOString(),
            'ends_at' => $this->ends_at?->toISOString(),
            'organizer_name' => $this->organizer_name,
            'organizer_contact' => $this->organizer_contact,
            'status' => $this->status,
            'is_published' => (bool) $this->is_published,
            'admin_note' => $this->admin_note,
            'user' => $this->whenLoaded('user', fn () => [
                'id' => $this->user->id,
                'name' => $this->user->name,
                'email' => $this->user->email,
            ]),
            'category' => $this->whenLoaded('category'),
            'ticket_types' => $this->whenLoaded('ticketTypes', fn () => $this->ticketTypes->map(fn ($t) => [
                'id' => $t->id,
                'name' => $t->name,
                'description' => $t->description,
                'price' => $t->price,
                'quota' => $t->quota,
                'sold' => $t->sold,
                'available' => $t->available,
                'sales_starts_at' => $t->sales_starts_at?->toISOString(),
                'sales_ends_at' => $t->sales_ends_at?->toISOString(),
                'sale_status' => $t->saleStatus(),
                'is_on_sale' => $t->isPurchasable(),
            ])),
            'created_at' => $this->created_at?->toISOString(),
        ];
    }
}

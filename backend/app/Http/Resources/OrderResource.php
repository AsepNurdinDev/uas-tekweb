<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class OrderResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'order_code' => $this->order_code,
            'status' => $this->status,
            'payment_gateway' => $this->payment_gateway,
            'payment_type' => $this->payment_type,
            'payment_redirect_url' => $this->snap_redirect_url,
            'total_amount' => $this->total_amount,
            'payment_proof_url' => $this->payment_proof_path ? url('storage/'.$this->payment_proof_path) : null,
            'payment_note' => $this->payment_note,
            'admin_note' => $this->admin_note,
            'paid_at' => $this->paid_at?->toISOString(),
            'expires_at' => $this->expires_at?->toISOString(),
            'user' => $this->whenLoaded('user', fn () => [
                'id' => $this->user->id,
                'name' => $this->user->name,
                'email' => $this->user->email,
            ]),
            'event' => $this->whenLoaded('event', fn () => [
                'id' => $this->event->id,
                'title' => $this->event->title,
                'starts_at' => $this->event->starts_at?->toISOString(),
            ]),
            'items' => $this->whenLoaded('items'),
            'tickets' => $this->whenLoaded('tickets'),
            'created_at' => $this->created_at?->toISOString(),
        ];
    }
}

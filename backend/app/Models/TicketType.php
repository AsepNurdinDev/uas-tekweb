<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class TicketType extends Model
{
    protected $fillable = ['event_id', 'name', 'description', 'price', 'quota', 'sold'];

    protected $casts = ['price' => 'integer', 'quota' => 'integer', 'sold' => 'integer'];

    public function event(): BelongsTo
    {
        return $this->belongsTo(Event::class);
    }

    public function getAvailableAttribute(): int
    {
        return max(0, $this->quota - $this->sold);
    }
}

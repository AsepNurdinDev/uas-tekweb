<?php

namespace App\Models;

use Carbon\CarbonInterface;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class TicketType extends Model
{
    protected $fillable = [
        'event_id',
        'name',
        'description',
        'price',
        'quota',
        'sold',
        'sales_starts_at',
        'sales_ends_at',
    ];

    protected $casts = [
        'price' => 'integer',
        'quota' => 'integer',
        'sold' => 'integer',
        'sales_starts_at' => 'datetime',
        'sales_ends_at' => 'datetime',
    ];

    public function event(): BelongsTo
    {
        return $this->belongsTo(Event::class);
    }

    public function getAvailableAttribute(): int
    {
        return max(0, $this->quota - $this->sold);
    }

    public function isWithinSalePeriod(?CarbonInterface $at = null): bool
    {
        $now = $at ?? now();

        if ($this->sales_starts_at && $now->lt($this->sales_starts_at)) {
            return false;
        }

        if ($this->sales_ends_at && $now->gt($this->sales_ends_at)) {
            return false;
        }

        return true;
    }

    public function saleStatus(?CarbonInterface $at = null): string
    {
        $now = $at ?? now();

        if ($this->sales_ends_at && $now->gt($this->sales_ends_at)) {
            return 'expired';
        }

        if ($this->available <= 0) {
            return 'sold_out';
        }

        if ($this->sales_starts_at && $now->lt($this->sales_starts_at)) {
            return 'upcoming';
        }

        return 'on_sale';
    }

    public function isPurchasable(?CarbonInterface $at = null): bool
    {
        return $this->available > 0 && $this->isWithinSalePeriod($at);
    }
}

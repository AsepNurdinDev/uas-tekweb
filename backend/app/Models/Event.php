<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Event extends Model
{
    protected $fillable = ['user_id', 'category_id', 'title', 'slug', 'description', 'poster_path', 'venue_name', 'address', 'city', 'starts_at', 'ends_at', 'organizer_name', 'organizer_contact', 'status', 'is_published', 'admin_note', 'approved_by', 'approved_at'];

    protected $casts = ['starts_at' => 'datetime', 'ends_at' => 'datetime', 'is_published' => 'boolean', 'approved_at' => 'datetime'];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function category(): BelongsTo
    {
        return $this->belongsTo(Category::class);
    }

    public function approver(): BelongsTo
    {
        return $this->belongsTo(User::class, 'approved_by');
    }

    public function ticketTypes(): HasMany
    {
        return $this->hasMany(TicketType::class);
    }

    public function orders(): HasMany
    {
        return $this->hasMany(Order::class);
    }

    public function scopePubliclyVisible($q)
    {
        return $q->where('status', 'approved')->where('is_published', true)->where('starts_at', '>=', now()->subDays(1));
    }
}

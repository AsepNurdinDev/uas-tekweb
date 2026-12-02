<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('events', function (Blueprint $t) {
            $t->id();
            $t->foreignId('user_id')->nullable()->constrained()->nullOnDelete();
            $t->foreignId('category_id')->constrained()->restrictOnDelete();
            $t->string('title');
            $t->string('slug')->unique();
            $t->longText('description');
            $t->string('poster_path')->nullable();
            $t->string('venue_name');
            $t->string('address', 500);
            $t->string('city', 100);
            $t->dateTime('starts_at');
            $t->dateTime('ends_at');
            $t->string('organizer_name');
            $t->string('organizer_contact')->nullable();
            $t->string('status')->default('pending')->index();
            $t->boolean('is_published')->default(false)->index();
            $t->text('admin_note')->nullable();
            $t->foreignId('approved_by')->nullable()->constrained('users')->nullOnDelete();
            $t->timestamp('approved_at')->nullable();
            $t->timestamps();
            $t->index(['starts_at', 'status', 'is_published']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('events');
    }
};

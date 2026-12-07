<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('ticket_types', function (Blueprint $t) {
            $t->timestamp('sales_starts_at')->nullable()->after('sold');
            $t->timestamp('sales_ends_at')->nullable()->after('sales_starts_at');
        });
    }

    public function down(): void
    {
        Schema::table('ticket_types', function (Blueprint $t) {
            $t->dropColumn(['sales_starts_at', 'sales_ends_at']);
        });
    }
};

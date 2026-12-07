<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('orders', function (Blueprint $table) {
            $table->string('payment_gateway')->nullable()->after('status');
            $table->string('snap_token')->nullable();
            $table->text('snap_redirect_url')->nullable();
            $table->string('payment_transaction_id')->nullable()->index();
            $table->string('payment_type')->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('orders', function (Blueprint $table) {
            $table->dropIndex(['payment_transaction_id']);
            $table->dropColumn([
                'payment_gateway',
                'snap_token',
                'snap_redirect_url',
                'payment_transaction_id',
                'payment_type',
            ]);
        });
    }
};

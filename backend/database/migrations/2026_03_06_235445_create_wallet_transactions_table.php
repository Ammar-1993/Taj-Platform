<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('wallet_transactions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('wallet_id')->constrained()->restrictOnDelete();
            $table->foreignId('booking_id')->nullable()->constrained()->restrictOnDelete();
            $table->decimal('amount', 12, 2);
            $table->string('type');
            $table->string('description');
            // مرجع خارجي فريد لحركات الشحن (مثال: moyasar:invoice:xxxx) لمنع تكرار الشحن لنفس الدفعة
            $table->string('provider_reference', 191)->nullable();
            $table->timestamps();

            $table->unique('provider_reference', 'uniq_wallet_tx_provider_reference');
            $table->index(['wallet_id', 'created_at']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('wallet_transactions');
    }
};

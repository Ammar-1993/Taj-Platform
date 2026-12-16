<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('bookings', function (Blueprint $table) {
            $table->id();
            $table->foreignId('student_id')->constrained('users')->restrictOnDelete();
            $table->foreignId('booked_by_id')->constrained('users')->restrictOnDelete();
            $table->foreignId('teacher_id')->constrained('users')->restrictOnDelete();

            // الجدار الفولاذي
            $table->foreignId('teacher_slot_id')->constrained()->restrictOnDelete();

            $table->foreignId('promo_code_id')->nullable()->constrained()->nullOnDelete();
            $table->boolean('is_free_trial')->default(false);

            $table->date('booking_date');
            $table->decimal('session_price', 12, 2)->unsigned();
            $table->decimal('discount_amount', 12, 2)->unsigned()->default(0.00);
            $table->decimal('net_paid', 12, 2)->unsigned();

            $table->string('agora_channel')->unique();
            $table->string('whiteboard_room_uuid')->nullable();

            $table->timestamp('teacher_joined_at')->nullable();
            $table->timestamp('student_joined_at')->nullable();
            $table->timestamp('last_heartbeat_at')->nullable();
            $table->timestamp('completed_at')->nullable();

            $table->enum('status', ['pending_payment', 'scheduled', 'in_progress', 'completed', 'cancelled', 'refunded', 'abandoned'])->default('pending_payment')->index();

            $table->json('metadata')->nullable();

            $table->timestamps();
            $table->softDeletes();

            // فهارس مركبة (Composite Indexes) بدلاً من الفهرس الفردي الضعيف
            $table->index(['teacher_id', 'status', 'booking_date']);
            $table->index(['student_id', 'status']);
            $table->index(['status', 'booking_date'], 'idx_bookings_status_date');
            $table->index(['booked_by_id', 'status', 'booking_date'], 'idx_bookings_booked_by_status_date');
        });
        if (DB::getDriverName() === 'mysql') {
            DB::statement('ALTER TABLE bookings ADD CONSTRAINT chk_prices CHECK (session_price >= 0 AND discount_amount >= 0 AND net_paid >= 0)');
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('bookings');
    }
};

<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('teacher_slots', function (Blueprint $table) {
            $table->id();
            $table->foreignId('teacher_id')->constrained('users')->cascadeOnDelete();
            $table->date('slot_date')->index();
            $table->time('start_time');
            $table->time('end_time');
            $table->enum('status', ['available', 'booked'])->default('available')->index();
            $table->timestamps();
            $table->softDeletes();

            // Composite Index لتسريع البحث
            $table->index(['teacher_id', 'slot_date', 'status']);
        });

        if (DB::getDriverName() === 'mysql') {
            DB::statement('ALTER TABLE teacher_slots ADD CONSTRAINT chk_time_logic CHECK (end_time > start_time)');
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('teacher_slots');
    }
};

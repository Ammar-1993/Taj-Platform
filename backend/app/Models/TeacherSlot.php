<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;

class TeacherSlot extends Model
{
    use HasFactory, SoftDeletes;

    protected $guarded = ['id'];

    protected function casts(): array
    {
        return [
            'slot_date' => 'date',
        ];
    }

    protected static function booted(): void
    {
        static::saved(function (TeacherSlot $slot) {
            $teacherId = $slot->teacher_id;
            DB::afterCommit(static fn () => self::clearSlotCache($teacherId));
        });

        static::deleted(function (TeacherSlot $slot) {
            $teacherId = $slot->teacher_id;
            DB::afterCommit(static fn () => self::clearSlotCache($teacherId));
        });
    }

    public static function clearSlotCache(int $teacherId): void
    {
        try {
            if (Cache::supportsTags()) {
                Cache::tags(["teacher_{$teacherId}", 'slots'])->flush();
                Cache::tags(["teacher_{$teacherId}", 'teacher_slots'])->flush();
                Cache::tags(['teachers', 'discovery'])->flush();
            } else {
                Cache::forget("discovery:teacher:{$teacherId}:slots:".now()->toDateString());
                Cache::forget("teacher_schedule:{$teacherId}:slots:".now()->toDateString());
                Cache::forget("teacher:{$teacherId}:slots:".now()->toDateString());
            }
        } catch (\Throwable $e) {
            Log::warning("Failed to clear slot caches for teacher #{$teacherId}: ".$e->getMessage());
        }
    }

    public function teacher(): BelongsTo
    {
        return $this->belongsTo(User::class, 'teacher_id');
    }

    public function booking(): HasOne
    {
        return $this->hasOne(Booking::class);
    }

    public function bookings(): HasMany
    {
        return $this->hasMany(Booking::class);
    }
}

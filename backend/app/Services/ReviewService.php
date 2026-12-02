<?php

namespace App\Services;

use App\Exceptions\DomainException;
use App\Models\Booking;
use App\Models\Review;
use App\Models\TeacherProfile;
use App\Models\User;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Support\Facades\DB;

class ReviewService
{
    /**
     * Submit a review for a completed booking and mathematically update the teacher's rating inside an atomic transaction.
     *
     * @throws DomainException
     */
    public function submitReview(User $user, int $bookingId, int $rating, ?string $comment = null): Review
    {
        try {
            return DB::transaction(function () use ($user, $bookingId, $rating, $comment) {
                // 1. Lock the booking row to serialize concurrent review attempts and validate state atomically
                $booking = Booking::where('id', $bookingId)
                    ->where(function ($q) use ($user) {
                        $q->where('student_id', $user->id)->orWhere('booked_by_id', $user->id);
                    })
                    ->lockForUpdate()
                    ->first();

                if (! $booking) {
                    throw new DomainException('عفواً، سِجل الحجز هذا غير موجود أو لا تملك صلاحية تقييمه.');
                }

                if ($booking->status !== 'completed') {
                    throw new DomainException('لا يمكن تقييم حصة لم تكتمل بعد.');
                }

                if ($booking->review()->exists()) {
                    throw new DomainException('لقد قمت بتقييم هذه الحصة مسبقاً.');
                }

                // 2. Create the Review (guarded by DB unique constraint on booking_id)
                $review = Review::create([
                    'booking_id' => $booking->id,
                    'student_id' => $booking->student_id,
                    'teacher_id' => $booking->teacher_id,
                    'rating' => $rating,
                    'comment' => $comment,
                    'is_published' => true,
                ]);

                // 3. Safely lock the teacher profile row and update calculations
                $profile = TeacherProfile::where('user_id', $booking->teacher_id)->lockForUpdate()->first();

                if ($profile) {
                    $oldCount = $profile->reviews_count;
                    $oldAvg = $profile->average_rating;

                    $newCount = $oldCount + 1;
                    $newAvg = (($oldAvg * $oldCount) + $rating) / $newCount;

                    $profile->update([
                        'reviews_count' => $newCount,
                        'average_rating' => round($newAvg, 2),
                    ]);
                }

                return $review;
            });
        } catch (UniqueConstraintViolationException $e) {
            throw new DomainException('لقد قمت بتقييم هذه الحصة مسبقاً.', 400, 0, $e);
        }
    }
}

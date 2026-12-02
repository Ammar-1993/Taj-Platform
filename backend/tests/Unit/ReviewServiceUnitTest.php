<?php

namespace Tests\Unit;

use App\Exceptions\DomainException;
use App\Models\Booking;
use App\Models\Review;
use App\Models\Subject;
use App\Models\TeacherSlot;
use App\Models\User;
use App\Services\ReviewService;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class ReviewServiceUnitTest extends TestCase
{
    use RefreshDatabase;

    public function test_submit_review_success_updates_teacher_profile()
    {
        $subject = Subject::factory()->create(['name' => 'Math']);

        $teacher = User::factory()->create();
        $student = User::factory()->create();

        $teacher->teacherProfile()->create([
            'subject_id' => $subject->id,
            'average_rating' => 4.0,
            'reviews_count' => 1,
            'is_verified' => true,
        ]);

        $slot = TeacherSlot::factory()->create([
            'teacher_id' => $teacher->id,
            'status' => 'available',
        ]);

        $booking = Booking::factory()->create([
            'student_id' => $student->id,
            'teacher_id' => $teacher->id,
            'booked_by_id' => $student->id,
            'teacher_slot_id' => $slot->id,
            'status' => 'completed',
        ]);

        $service = new ReviewService;
        $review = $service->submitReview($student, $booking->id, 5, 'Excellent');

        $this->assertInstanceOf(Review::class, $review);
        $this->assertEquals(5, $review->rating);
        $this->assertEquals(2, $teacher->teacherProfile->refresh()->reviews_count);
        $this->assertEquals(4.5, $teacher->teacherProfile->refresh()->average_rating);
    }

    public function test_submit_review_fails_for_non_completed_booking()
    {
        $subject = Subject::factory()->create(['name' => 'English']);

        $teacher = User::factory()->create();
        $student = User::factory()->create();

        $teacher->teacherProfile()->create([
            'subject_id' => $subject->id,
            'is_verified' => true,
        ]);

        $slot = TeacherSlot::factory()->create([
            'teacher_id' => $teacher->id,
            'status' => 'available',
        ]);

        $booking = Booking::factory()->create([
            'student_id' => $student->id,
            'teacher_id' => $teacher->id,
            'booked_by_id' => $student->id,
            'teacher_slot_id' => $slot->id,
            'status' => 'scheduled',
        ]);

        $this->expectException(DomainException::class);
        $this->expectExceptionMessage('لا يمكن تقييم حصة لم تكتمل بعد.');

        $service = new ReviewService;
        $service->submitReview($student, $booking->id, 4, 'Okay');
    }

    public function test_submit_review_fails_when_user_is_not_owner()
    {
        $subject = Subject::factory()->create(['name' => 'History']);

        $teacher = User::factory()->create();
        $student = User::factory()->create();
        $otherUser = User::factory()->create();

        $teacher->teacherProfile()->create([
            'subject_id' => $subject->id,
            'is_verified' => true,
        ]);

        $slot = TeacherSlot::factory()->create([
            'teacher_id' => $teacher->id,
            'status' => 'available',
        ]);

        $booking = Booking::factory()->create([
            'student_id' => $student->id,
            'teacher_id' => $teacher->id,
            'booked_by_id' => $student->id,
            'teacher_slot_id' => $slot->id,
            'status' => 'completed',
        ]);

        $this->expectException(DomainException::class);
        $this->expectExceptionMessage('عفواً، سِجل الحجز هذا غير موجود أو لا تملك صلاحية تقييمه.');

        $service = new ReviewService;
        $service->submitReview($otherUser, $booking->id, 3, 'Not allowed');
    }

    public function test_submit_review_fails_for_duplicate_review()
    {
        $subject = Subject::factory()->create(['name' => 'Science']);

        $teacher = User::factory()->create();
        $student = User::factory()->create();

        $teacher->teacherProfile()->create([
            'subject_id' => $subject->id,
            'is_verified' => true,
        ]);

        $slot = TeacherSlot::factory()->create([
            'teacher_id' => $teacher->id,
            'status' => 'available',
        ]);

        $booking = Booking::factory()->create([
            'student_id' => $student->id,
            'teacher_id' => $teacher->id,
            'booked_by_id' => $student->id,
            'teacher_slot_id' => $slot->id,
            'status' => 'completed',
        ]);

        $booking->review()->create([
            'student_id' => $student->id,
            'teacher_id' => $teacher->id,
            'rating' => 5,
            'comment' => 'Nice',
            'is_published' => true,
        ]);

        $this->expectException(DomainException::class);
        $this->expectExceptionMessage('لقد قمت بتقييم هذه الحصة مسبقاً.');

        $service = new ReviewService;
        $service->submitReview($student, $booking->id, 4, 'Again');
    }

    public function test_unique_constraint_race_is_converted_to_domain_exception_without_corrupting_metrics(): void
    {
        $subject = Subject::factory()->create(['name' => 'Physics']);

        $teacher = User::factory()->create();
        $student = User::factory()->create();

        $teacher->teacherProfile()->create([
            'subject_id' => $subject->id,
            'average_rating' => 4.0,
            'reviews_count' => 1,
            'is_verified' => true,
        ]);

        $slot = TeacherSlot::factory()->create([
            'teacher_id' => $teacher->id,
            'status' => 'booked',
        ]);

        $booking = Booking::factory()->create([
            'student_id' => $student->id,
            'teacher_id' => $teacher->id,
            'booked_by_id' => $student->id,
            'teacher_slot_id' => $slot->id,
            'status' => 'completed',
        ]);

        $injected = false;
        Review::creating(function () use ($booking, $student, $teacher, &$injected) {
            if (! $injected) {
                $injected = true;
                DB::table('reviews')->insert([
                    'booking_id' => $booking->id,
                    'student_id' => $student->id,
                    'teacher_id' => $teacher->id,
                    'rating' => 5,
                    'comment' => 'Concurrent winner',
                    'is_published' => true,
                    'created_at' => now(),
                    'updated_at' => now(),
                ]);
            }
        });

        try {
            $service = new ReviewService;

            try {
                $service->submitReview($student, $booking->id, 1, 'Concurrent loser');
                $this->fail('Expected DomainException on duplicate booking_id unique constraint violation.');
            } catch (DomainException $e) {
                $this->assertSame('لقد قمت بتقييم هذه الحصة مسبقاً.', $e->getMessage());
                $this->assertSame(400, $e->statusCode());
                $this->assertInstanceOf(UniqueConstraintViolationException::class, $e->getPrevious());
            }
        } finally {
            Review::flushEventListeners();
            Review::boot();
        }

        $profile = $teacher->teacherProfile->refresh();
        $this->assertSame(1, $profile->reviews_count);
        $this->assertEquals(4.0, (float) $profile->average_rating);
    }
}

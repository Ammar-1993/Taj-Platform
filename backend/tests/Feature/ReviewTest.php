<?php

namespace Tests\Feature;

use App\Models\Booking;
use App\Models\GradeLevel;
use App\Models\Subject;
use App\Models\TeacherProfile;
use App\Models\TeacherSlot;
use App\Models\User;
use App\Services\ReviewService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use RuntimeException;
use Spatie\Permission\Models\Role;
use Tests\TestCase;

class ReviewTest extends TestCase
{
    use RefreshDatabase;

    protected User $student;

    protected User $teacher;

    protected Booking $booking;

    protected function setUp(): void
    {
        parent::setUp();
        Role::firstOrCreate(['name' => 'student']);
        Role::firstOrCreate(['name' => 'teacher']);

        $this->student = User::factory()->create();
        $this->student->assignRole('student');

        $this->teacher = User::factory()->create();
        $this->teacher->assignRole('teacher');

        $grade = GradeLevel::create(['name' => 'Secondary', 'session_price' => 100.00]);
        $subject = Subject::create([
            'grade_level_id' => $grade->id,
            'name' => 'Math',
            'is_active' => true,
        ]);

        $this->teacher->teacherProfile()->create([
            'subject_id' => $subject->id,
            'bio' => 'Test Bio',
            'average_rating' => 0,
            'reviews_count' => 0,
        ]);

        $slot = TeacherSlot::create([
            'teacher_id' => $this->teacher->id,
            'slot_date' => now()->addDay()->toDateString(),
            'start_time' => '10:00:00',
            'end_time' => '11:00:00',
            'status' => 'booked',
        ]);

        $this->booking = Booking::create([
            'student_id' => $this->student->id,
            'booked_by_id' => $this->student->id,
            'teacher_id' => $this->teacher->id,
            'teacher_slot_id' => $slot->id,
            'booking_date' => now()->toDateString(),
            'session_price' => 100.00,
            'discount_amount' => 0,
            'net_paid' => 100.00,
            'status' => 'completed',
            'agora_channel' => 'channel_'.uniqid(),
        ]);
    }

    public function test_student_can_review_completed_booking()
    {
        $payload = [
            'booking_id' => $this->booking->id,
            'rating' => 5,
            'comment' => 'Great session!',
        ];

        $response = $this->actingAs($this->student)
            ->postJson('/api/v1/reviews', $payload);

        $response->assertStatus(200)
            ->assertJson(['status' => 'success']);

        $this->assertDatabaseHas('reviews', [
            'booking_id' => $this->booking->id,
            'rating' => 5,
        ]);

        $profile = TeacherProfile::where('user_id', $this->teacher->id)->first();
        $this->assertEquals(1, $profile->reviews_count);
        $this->assertEquals(5.0, $profile->average_rating);
    }

    public function test_it_prevents_reviewing_non_completed_booking()
    {
        $this->booking->update(['status' => 'scheduled']);

        $payload = [
            'booking_id' => $this->booking->id,
            'rating' => 5,
        ];

        $response = $this->actingAs($this->student)
            ->postJson('/api/v1/reviews', $payload);

        $response->assertStatus(400);
    }

    public function test_it_prevents_duplicate_reviews()
    {
        $this->booking->review()->create([
            'student_id' => $this->student->id,
            'teacher_id' => $this->teacher->id,
            'rating' => 4,
        ]);

        $payload = [
            'booking_id' => $this->booking->id,
            'rating' => 5,
        ];

        $response = $this->actingAs($this->student)
            ->postJson('/api/v1/reviews', $payload);

        $response->assertStatus(400);
    }

    public function test_duplicate_review_submission_does_not_corrupt_teacher_rating_metrics(): void
    {
        $firstResponse = $this->actingAs($this->student)
            ->postJson('/api/v1/reviews', [
                'booking_id' => $this->booking->id,
                'rating' => 5,
                'comment' => 'First review',
            ]);

        $firstResponse->assertStatus(200);

        $duplicateResponse = $this->actingAs($this->student)
            ->postJson('/api/v1/reviews', [
                'booking_id' => $this->booking->id,
                'rating' => 1,
                'comment' => 'Duplicate attempt',
            ]);

        $duplicateResponse->assertStatus(400)
            ->assertJson([
                'status' => 'error',
                'message' => 'لقد قمت بتقييم هذه الحصة مسبقاً.',
            ]);

        $this->assertDatabaseCount('reviews', 1);
        $this->assertDatabaseHas('reviews', [
            'booking_id' => $this->booking->id,
            'rating' => 5,
        ]);

        $profile = TeacherProfile::where('user_id', $this->teacher->id)->firstOrFail();
        $this->assertSame(1, $profile->reviews_count);
        $this->assertEquals(5.0, (float) $profile->average_rating);
    }

    public function test_unexpected_infrastructure_error_on_review_store_returns_500_without_leaking_details(): void
    {
        config(['app.debug' => false]);

        $this->mock(ReviewService::class)
            ->shouldReceive('submitReview')
            ->once()
            ->andThrow(new RuntimeException('SQLSTATE[HY000]: Secret internal review query failure'));

        $response = $this->actingAs($this->student)
            ->postJson('/api/v1/reviews', [
                'booking_id' => $this->booking->id,
                'rating' => 5,
            ]);

        $response->assertStatus(500)
            ->assertJsonPath('message', 'Server Error')
            ->assertDontSee('Secret internal review query failure');
    }
}

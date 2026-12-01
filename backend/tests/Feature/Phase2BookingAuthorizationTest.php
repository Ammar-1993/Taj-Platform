<?php

namespace Tests\Feature;

use App\Jobs\ProvisionVirtualClassroom;
use App\Models\Booking;
use App\Models\GradeLevel;
use App\Models\TeacherSlot;
use App\Models\User;
use App\Services\BookingService;
use App\Services\WalletService;
use Exception;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Queue;
use Laravel\Sanctum\Sanctum;
use PHPUnit\Framework\Attributes\Test;
use Spatie\Permission\Models\Role;
use Tests\TestCase;

class Phase2BookingAuthorizationTest extends TestCase
{
    use RefreshDatabase;

    protected BookingService $bookingService;

    protected WalletService $walletService;

    protected GradeLevel $grade;

    protected function setUp(): void
    {
        parent::setUp();
        Queue::fake([ProvisionVirtualClassroom::class]);

        Role::firstOrCreate(['name' => 'parent']);
        Role::firstOrCreate(['name' => 'student']);
        Role::firstOrCreate(['name' => 'teacher']);
        Role::firstOrCreate(['name' => 'admin']);

        $this->bookingService = app(BookingService::class);
        $this->walletService = app(WalletService::class);
        $this->grade = GradeLevel::create([
            'name' => 'ثانوي',
            'session_price' => 100.00,
            'is_active' => true,
        ]);
    }

    #[Test]
    public function parent_can_book_for_own_child_even_when_child_cannot_book_independently(): void
    {
        $parent = User::factory()->create();
        $parent->assignRole('parent');
        $this->walletService->processTransaction($parent, 200.00, 'deposit', 'شحن');

        $child = User::factory()->create(['parent_id' => $parent->id]);
        $child->assignRole('student');
        $child->studentProfile()->create([
            'grade_level_id' => $this->grade->id,
            'can_book_independently' => false,
        ]);

        $slot = $this->createAvailableSlot();

        $booking = $this->bookingService->createBooking($parent, $slot->id, null, $child->id);

        $this->assertEquals($child->id, $booking->student_id);
        $this->assertEquals($parent->id, $booking->booked_by_id);
        $this->assertEquals('booked', $slot->refresh()->status);
        $this->assertEquals(100.00, (float) $parent->wallet->refresh()->balance);
    }

    #[Test]
    public function parent_cannot_book_for_another_parents_child(): void
    {
        $parentA = User::factory()->create();
        $parentA->assignRole('parent');
        $this->walletService->processTransaction($parentA, 200.00, 'deposit', 'شحن');

        $parentB = User::factory()->create();
        $parentB->assignRole('parent');

        $childOfB = User::factory()->create(['parent_id' => $parentB->id]);
        $childOfB->assignRole('student');
        $childOfB->studentProfile()->create(['grade_level_id' => $this->grade->id]);

        $slot = $this->createAvailableSlot();

        try {
            $this->bookingService->createBooking($parentA, $slot->id, null, $childOfB->id);
            $this->fail('Expected exception for cross-parent child booking.');
        } catch (Exception $e) {
            $this->assertSame('الابن المختار غير صالح أو لا يتبع لك.', $e->getMessage());
        }

        $this->assertEquals('available', $slot->refresh()->status);
        $this->assertEquals(200.00, (float) $parentA->wallet->refresh()->balance);
    }

    #[Test]
    public function parent_cannot_book_for_child_without_student_role(): void
    {
        $parent = User::factory()->create();
        $parent->assignRole('parent');
        $this->walletService->processTransaction($parent, 200.00, 'deposit', 'شحن');

        $nonStudentChild = User::factory()->create(['parent_id' => $parent->id]);
        $nonStudentChild->assignRole('teacher');
        $nonStudentChild->studentProfile()->create(['grade_level_id' => $this->grade->id]);

        $slot = $this->createAvailableSlot();

        $this->expectException(Exception::class);
        $this->expectExceptionMessage('المستخدم المختار ليس حساب طالب صالح.');

        $this->bookingService->createBooking($parent, $slot->id, null, $nonStudentChild->id);
    }

    #[Test]
    public function student_cannot_pass_another_users_child_id_to_create_booking(): void
    {
        $student = User::factory()->create();
        $student->assignRole('student');
        $student->studentProfile()->create(['grade_level_id' => $this->grade->id]);
        $this->walletService->processTransaction($student, 200.00, 'deposit', 'شحن');

        $otherUser = User::factory()->create();
        $otherUser->assignRole('student');

        $slot = $this->createAvailableSlot();

        $this->expectException(Exception::class);
        $this->expectExceptionMessage('غير مصرح لك بالحجز نيابة عن مستخدم آخر.');

        $this->bookingService->createBooking($student, $slot->id, null, $otherUser->id);
    }

    #[Test]
    public function teacher_cannot_invoke_create_booking(): void
    {
        $teacher = User::factory()->create();
        $teacher->assignRole('teacher');
        $this->walletService->processTransaction($teacher, 200.00, 'deposit', 'شحن');

        $slot = $this->createAvailableSlot();

        $this->expectException(Exception::class);
        $this->expectExceptionMessage('عفواً، هذه الخدمة متاحة للطلاب وأولياء الأمور فقط.');

        $this->bookingService->createBooking($teacher, $slot->id);
    }

    #[Test]
    public function restricted_child_cannot_bypass_request_and_call_create_booking_directly(): void
    {
        $parent = User::factory()->create();
        $parent->assignRole('parent');

        $child = User::factory()->create(['parent_id' => $parent->id]);
        $child->assignRole('student');
        $child->studentProfile()->create([
            'grade_level_id' => $this->grade->id,
            'can_book_independently' => false,
        ]);
        $this->walletService->processTransaction($child, 200.00, 'deposit', 'شحن');

        $slot = $this->createAvailableSlot();

        $this->expectException(Exception::class);
        $this->expectExceptionMessage('عفواً، حسابك غير مصرح له بالحجز والدفع المباشر.');

        $this->bookingService->createBooking($child, $slot->id);
    }

    #[Test]
    public function unrestricted_child_can_book_directly(): void
    {
        $parent = User::factory()->create();
        $parent->assignRole('parent');

        $child = User::factory()->create(['parent_id' => $parent->id]);
        $child->assignRole('student');
        $child->studentProfile()->create([
            'grade_level_id' => $this->grade->id,
            'can_book_independently' => true,
        ]);
        $this->walletService->processTransaction($child, 200.00, 'deposit', 'شحن');

        $slot = $this->createAvailableSlot();

        $booking = $this->bookingService->createBooking($child, $slot->id);

        $this->assertEquals($child->id, $booking->student_id);
        $this->assertEquals($child->id, $booking->booked_by_id);
        $this->assertEquals('booked', $slot->refresh()->status);
    }

    #[Test]
    public function unrelated_user_cannot_cancel_someone_elses_booking_via_service(): void
    {
        [$booking, $slot] = $this->createBookingFixture('scheduled');
        $stranger = User::factory()->create();
        $stranger->assignRole('student');

        try {
            $this->bookingService->cancelBooking($booking, $stranger);
            $this->fail('Expected authorization exception on cancelBooking.');
        } catch (Exception $e) {
            $this->assertSame('غير مصرح لك بإلغاء هذه الحصة.', $e->getMessage());
        }

        $this->assertEquals('scheduled', $booking->refresh()->status);
        $this->assertEquals('booked', $slot->refresh()->status);
    }

    #[Test]
    public function unrelated_user_cannot_complete_someone_elses_booking_via_service(): void
    {
        [$booking, , $teacher] = $this->createBookingFixture('in_progress');
        $otherTeacher = User::factory()->create();
        $otherTeacher->assignRole('teacher');

        try {
            $this->bookingService->completeBooking($booking, $otherTeacher);
            $this->fail('Expected authorization exception on completeBooking.');
        } catch (Exception $e) {
            $this->assertSame('غير مصرح لك بإنهاء هذه الحصة.', $e->getMessage());
        }

        $this->assertEquals('in_progress', $booking->refresh()->status);
        $this->assertEquals(0.00, (float) ($teacher->wallet?->balance ?? 0));
    }

    #[Test]
    public function complete_endpoint_passes_actor_to_booking_service(): void
    {
        [$booking, , $teacher] = $this->createBookingFixture('in_progress');
        Sanctum::actingAs($teacher);

        $response = $this->patchJson("/api/v1/bookings/{$booking->id}/complete");

        $response->assertStatus(200)
            ->assertJsonPath('status', 'success');

        $booking->refresh();
        $this->assertEquals('completed', $booking->status);
        $this->assertEquals($teacher->id, $booking->metadata['completed_by_id'] ?? null);
    }

    private function createAvailableSlot(?User $teacher = null): TeacherSlot
    {
        $teacher ??= tap(User::factory()->create(), fn (User $u) => $u->assignRole('teacher'));

        return TeacherSlot::create([
            'teacher_id' => $teacher->id,
            'slot_date' => now()->addDay()->toDateString(),
            'start_time' => '10:00:00',
            'end_time' => '11:00:00',
            'status' => 'available',
        ]);
    }

    /**
     * @return array{0: Booking, 1: TeacherSlot, 2: User, 3: User}
     */
    private function createBookingFixture(string $status): array
    {
        $teacher = User::factory()->create();
        $teacher->assignRole('teacher');

        $student = User::factory()->create();
        $student->assignRole('student');

        $slot = TeacherSlot::create([
            'teacher_id' => $teacher->id,
            'slot_date' => now()->subDay()->toDateString(),
            'start_time' => '10:00:00',
            'end_time' => '11:00:00',
            'status' => 'booked',
        ]);

        $booking = Booking::create([
            'student_id' => $student->id,
            'teacher_id' => $teacher->id,
            'booked_by_id' => $student->id,
            'teacher_slot_id' => $slot->id,
            'booking_date' => $slot->slot_date,
            'session_price' => 100.00,
            'discount_amount' => 0.00,
            'net_paid' => 100.00,
            'status' => $status,
            'agora_channel' => 'taj_auth_'.uniqid(),
        ]);

        return [$booking, $slot, $teacher, $student];
    }
}

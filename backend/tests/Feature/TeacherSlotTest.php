<?php

namespace Tests\Feature;

use App\Models\GradeLevel;
use App\Models\Subject;
use App\Models\TeacherSlot;
use App\Models\User;
use App\Services\WalletService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Queue;
use Spatie\Permission\Models\Role;
use Tests\TestCase;

class TeacherSlotTest extends TestCase
{
    use RefreshDatabase;

    protected User $teacher;

    protected function setUp(): void
    {
        parent::setUp();
        Role::firstOrCreate(['name' => 'teacher']);

        $this->teacher = User::factory()->create();
        $this->teacher->assignRole('teacher');

        $grade = GradeLevel::create(['name' => 'Primary 1', 'session_price' => 50]);
        $subject = Subject::create([
            'grade_level_id' => $grade->id,
            'name' => 'Math',
            'is_active' => true,
        ]);

        $this->teacher->teacherProfile()->create([
            'subject_id' => $subject->id,
            'bio' => 'Teaching info',
            'is_verified' => true,
        ]);
    }

    public function test_teacher_can_list_their_slots()
    {
        TeacherSlot::create([
            'teacher_id' => $this->teacher->id,
            'slot_date' => now()->addDay()->toDateString(),
            'start_time' => '10:00:00',
            'end_time' => '11:00:00',
            'status' => 'available',
        ]);

        $response = $this->actingAs($this->teacher)
            ->getJson('/api/v1/teacher/slots');

        $response->assertStatus(200)
            ->assertJsonStructure(['status', 'data']);
    }

    public function test_teacher_can_create_a_new_slot()
    {
        $payload = [
            'slot_date' => now()->addDay()->toDateString(),
            'start_time' => '14:00',
            'end_time' => '15:00',
        ];

        $response = $this->actingAs($this->teacher)
            ->postJson('/api/v1/teacher/slots', $payload);

        $response->assertStatus(201)
            ->assertJson([
                'status' => 'success',
                'message' => 'تم إضافة الموعد بنجاح!',
            ]);

        $this->assertDatabaseHas('teacher_slots', [
            'teacher_id' => $this->teacher->id,
            'slot_date' => $payload['slot_date'].' 00:00:00',
            'start_time' => '14:00',
        ]);
    }

    public function test_it_prevents_overlapping_slots_for_same_teacher()
    {
        TeacherSlot::create([
            'teacher_id' => $this->teacher->id,
            'slot_date' => now()->addDay()->toDateString(),
            'start_time' => '10:00:00',
            'end_time' => '11:00:00',
            'status' => 'available',
        ]);

        $payload = [
            'slot_date' => now()->addDay()->toDateString(),
            'start_time' => '10:30:00',
            'end_time' => '11:30:00',
        ];

        $response = $this->actingAs($this->teacher)
            ->postJson('/api/v1/teacher/slots', $payload);

        $response->assertStatus(422);
    }

    public function test_teacher_can_delete_available_slot()
    {
        $slot = TeacherSlot::create([
            'teacher_id' => $this->teacher->id,
            'slot_date' => now()->addDay()->toDateString(),
            'start_time' => '10:00:00',
            'end_time' => '11:00:00',
            'status' => 'available',
        ]);

        $response = $this->actingAs($this->teacher)
            ->deleteJson("/api/v1/teacher/slots/{$slot->id}");

        $response->assertStatus(200);
        $this->assertDatabaseMissing('teacher_slots', ['id' => $slot->id]);
    }

    public function test_it_prevents_deleting_booked_slot()
    {
        $slot = TeacherSlot::create([
            'teacher_id' => $this->teacher->id,
            'slot_date' => now()->addDay()->toDateString(),
            'start_time' => '10:00:00',
            'end_time' => '11:00:00',
            'status' => 'booked',
        ]);

        $response = $this->actingAs($this->teacher)
            ->deleteJson("/api/v1/teacher/slots/{$slot->id}");

        $response->assertStatus(403);
    }

    public function test_teacher_slots_are_cached_and_invalidated_on_mutation()
    {
        $slotDate = now()->addDays(5)->toDateString();

        // 1. First fetch (empty slots for this date)
        $res1 = $this->actingAs($this->teacher)->getJson('/api/v1/teacher/slots');
        $res1->assertStatus(200);
        $this->assertArrayNotHasKey($slotDate, $res1->json('data'));

        // 2. Create slot (triggers TeacherSlot::booted() cache invalidation)
        $this->actingAs($this->teacher)->postJson('/api/v1/teacher/slots', [
            'slot_date' => $slotDate,
            'start_time' => '16:00',
            'end_time' => '17:00',
        ])->assertStatus(201);

        // 3. Second fetch must immediately reflect the new slot
        $res2 = $this->actingAs($this->teacher)->getJson('/api/v1/teacher/slots');
        $res2->assertStatus(200);
        $this->assertArrayHasKey($slotDate.' 00:00:00', $res2->json('data'));
    }

    public function test_non_teacher_cannot_create_slots(): void
    {
        Role::firstOrCreate(['name' => 'student']);
        $student = User::factory()->create();
        $student->assignRole('student');

        $response = $this->actingAs($student)->postJson('/api/v1/teacher/slots', [
            'slot_date' => now()->addDay()->toDateString(),
            'start_time' => '10:00',
            'end_time' => '11:00',
        ]);

        $response->assertStatus(403);
    }

    public function test_unverified_teacher_cannot_create_slots(): void
    {
        $this->teacher->teacherProfile->update(['is_verified' => false]);

        $response = $this->actingAs($this->teacher)->postJson('/api/v1/teacher/slots', [
            'slot_date' => now()->addDay()->toDateString(),
            'start_time' => '10:00',
            'end_time' => '11:00',
        ]);

        $response->assertStatus(403)
            ->assertJsonFragment(['status' => 'error']);
    }

    public function test_inactive_teacher_cannot_create_slots(): void
    {
        $this->teacher->update(['is_active' => false]);

        $response = $this->actingAs($this->teacher)->postJson('/api/v1/teacher/slots', [
            'slot_date' => now()->addDay()->toDateString(),
            'start_time' => '10:00',
            'end_time' => '11:00',
        ]);

        $response->assertStatus(403)
            ->assertJsonFragment(['status' => 'error']);
    }

    public function test_non_teacher_cannot_list_or_delete_slots(): void
    {
        Role::firstOrCreate(['name' => 'student']);
        $student = User::factory()->create();
        $student->assignRole('student');

        $listRes = $this->actingAs($student)->getJson('/api/v1/teacher/slots');
        $listRes->assertStatus(403);

        $deleteRes = $this->actingAs($student)->deleteJson('/api/v1/teacher/slots/1');
        $deleteRes->assertStatus(403);
    }

    public function test_cannot_create_slot_with_past_time_today(): void
    {
        $response = $this->actingAs($this->teacher)->postJson('/api/v1/teacher/slots', [
            'slot_date' => now()->toDateString(),
            'start_time' => '00:01',
            'end_time' => '00:30',
        ]);

        $response->assertStatus(422)
            ->assertJsonFragment(['status' => 'error']);
    }

    public function test_teacher_can_delete_reopened_slot_after_cancelled_booking_while_preserving_booking_history(): void
    {
        Queue::fake();
        Role::firstOrCreate(['name' => 'student']);

        $grade = GradeLevel::firstOrFail();
        $student = User::factory()->create();
        $student->assignRole('student');
        $student->studentProfile()->create(['grade_level_id' => $grade->id]);
        app(WalletService::class)->processTransaction($student, 200.00, 'deposit', 'شحن للاختبار');

        $slotDate = now()->addDays(3)->toDateString();
        $slot = TeacherSlot::create([
            'teacher_id' => $this->teacher->id,
            'slot_date' => $slotDate,
            'start_time' => '18:00:00',
            'end_time' => '19:00:00',
            'status' => 'available',
        ]);

        // 1. الطالب يحجز الموعد ثم يلغي الحجز قبل أكثر من 24 ساعة فيعود الموعد available
        $bookingResponse = $this->actingAs($student)
            ->postJson('/api/v1/bookings', ['teacher_slot_id' => $slot->id])
            ->assertStatus(201);

        $bookingId = $bookingResponse->json('data.id');

        $this->actingAs($student)
            ->patchJson("/api/v1/bookings/{$bookingId}/cancel")
            ->assertStatus(200);

        $this->assertSame('available', $slot->fresh()->status);

        // 2. المعلم يحذف الموعد المتاح رغم ارتباطه بحجز ملغى سابق (بدون خطأ SQL 1451)
        $this->actingAs($this->teacher)
            ->deleteJson("/api/v1/teacher/slots/{$slot->id}")
            ->assertStatus(200)
            ->assertJson([
                'status' => 'success',
                'message' => 'تم حذف الموعد بنجاح.',
            ]);

        $this->assertSoftDeleted('teacher_slots', ['id' => $slot->id]);

        // 3. الموعد يختفي من جدول المعلم ومن بحث الطلاب ويرفض الحجز عليه
        $teacherSchedule = $this->actingAs($this->teacher)
            ->getJson('/api/v1/teacher/slots')
            ->assertStatus(200);
        $this->assertEmpty($teacherSchedule->json('data'));

        $discoverySlots = $this->getJson("/api/v1/discovery/teachers/{$this->teacher->id}/slots")
            ->assertStatus(200);
        $this->assertEmpty($discoverySlots->json('data'));

        $this->actingAs($student)
            ->postJson('/api/v1/bookings', ['teacher_slot_id' => $slot->id])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['teacher_slot_id']);

        // 4. يستطيع المعلم إضافة موعد جديد في نفس الوقت دون تضارب مع السجل المحذوف ناعماً
        $this->actingAs($this->teacher)
            ->postJson('/api/v1/teacher/slots', [
                'slot_date' => $slotDate,
                'start_time' => '18:00',
                'end_time' => '19:00',
            ])
            ->assertStatus(201);

        // 5. سجل الحجز الملغى التاريخي يظل محتفظاً ببيانات وقت الموعد الأصلي كاملة
        $bookingsHistory = $this->actingAs($student)
            ->getJson('/api/v1/bookings?status=cancelled')
            ->assertStatus(200);

        $bookingsHistory->assertJsonPath('data.data.0.id', $bookingId)
            ->assertJsonPath('data.data.0.teacher_slot.id', $slot->id)
            ->assertJsonPath('data.data.0.teacher_slot.start_time', '18:00:00')
            ->assertJsonPath('data.data.0.teacher_slot.end_time', '19:00:00');
    }
}

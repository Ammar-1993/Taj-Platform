<?php

namespace Tests\Feature;

use App\Jobs\ProvisionVirtualClassroom;
use App\Models\Booking;
use App\Models\GradeLevel;
use App\Models\PromoCode;
use App\Models\Subject;
use App\Models\TeacherSlot;
use App\Models\User;
use App\Models\Wallet;
use App\Services\BookingService;
use App\Services\PaymentConfirmationService;
use App\Services\WalletService;
use Exception;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Queue;
use Laravel\Sanctum\Sanctum;
use PHPUnit\Framework\Attributes\Test;
use Spatie\Permission\Models\Role;
use Tests\TestCase;

class Phase4FinancialPrecisionAndEdgeCasesTest extends TestCase
{
    use RefreshDatabase;

    protected WalletService $walletService;

    protected BookingService $bookingService;

    protected function setUp(): void
    {
        parent::setUp();
        Queue::fake([ProvisionVirtualClassroom::class]);

        Role::firstOrCreate(['name' => 'student']);
        Role::firstOrCreate(['name' => 'teacher']);
        Role::firstOrCreate(['name' => 'admin']);

        $this->walletService = app(WalletService::class);
        $this->bookingService = app(BookingService::class);
    }

    #[Test]
    public function zero_wallet_user_attempting_to_book_fails_gracefully_without_null_pointer_crash(): void
    {
        $grade = GradeLevel::create(['name' => 'ثانوي', 'session_price' => 100.00, 'is_active' => true]);
        $subject = Subject::create(['name' => 'الرياضيات', 'grade_level_id' => $grade->id, 'is_active' => true]);

        $student = User::factory()->create();
        $student->assignRole('student');
        $student->studentProfile()->create(['grade_level_id' => $grade->id]);
        $this->assertNull($student->wallet);

        $teacher = User::factory()->create();
        $teacher->assignRole('teacher');
        $teacher->teacherProfile()->create(['subject_id' => $subject->id, 'bio' => 'Bio', 'is_verified' => true]);

        $slot = TeacherSlot::create([
            'teacher_id' => $teacher->id,
            'slot_date' => now()->addDay()->toDateString(),
            'start_time' => '10:00:00',
            'end_time' => '11:00:00',
            'status' => 'available',
        ]);

        Sanctum::actingAs($student);

        $response = $this->postJson('/api/v1/bookings', [
            'teacher_slot_id' => $slot->id,
        ]);

        $response->assertStatus(400)
            ->assertJson([
                'status' => 'error',
                'message' => 'عفواً، رصيد المحفظة غير كافٍ لإتمام العملية.',
            ]);

        $this->assertEquals('available', $slot->refresh()->status);
        $this->assertDatabaseCount('bookings', 0);
    }

    #[Test]
    public function fractional_promo_discount_uses_integer_halalas_and_matches_wallet_deduction(): void
    {
        $grade = GradeLevel::create(['name' => 'متوسط', 'session_price' => 100.00, 'is_active' => true]);

        $student = User::factory()->create();
        $student->assignRole('student');
        $student->studentProfile()->create(['grade_level_id' => $grade->id]);
        $this->walletService->processTransaction($student, 200.00, 'deposit', 'شحن مبدئي');

        $teacher = User::factory()->create();
        $teacher->assignRole('teacher');
        $slot = TeacherSlot::create([
            'teacher_id' => $teacher->id,
            'slot_date' => now()->addDay()->toDateString(),
            'start_time' => '14:00:00',
            'end_time' => '15:00:00',
            'status' => 'available',
        ]);

        PromoCode::create([
            'code' => 'ODD1777',
            'discount_percentage' => 17.77,
            'max_uses' => 10,
            'used_count' => 0,
        ]);

        $booking = $this->bookingService->createBooking($student, $slot->id, 'ODD1777');

        $this->assertEquals(100.00, (float) $booking->session_price);
        $this->assertEquals(17.77, (float) $booking->discount_amount);
        $this->assertEquals(82.23, (float) $booking->net_paid);
        $this->assertEquals(117.77, (float) $student->wallet->fresh()->balance);

        $reconciliation = $this->walletService->reconcileBalance($student);
        $this->assertTrue($reconciliation['is_reconciled']);
        $this->assertSame(0.0, $reconciliation['discrepancy']);
    }

    #[Test]
    public function hundred_percent_promo_code_booking_succeeds_without_zero_amount_wallet_debit(): void
    {
        $grade = GradeLevel::create(['name' => 'ابتدائي', 'session_price' => 80.00, 'is_active' => true]);

        $student = User::factory()->create();
        $student->assignRole('student');
        $student->studentProfile()->create(['grade_level_id' => $grade->id]);

        $teacher = User::factory()->create();
        $teacher->assignRole('teacher');
        $slot = TeacherSlot::create([
            'teacher_id' => $teacher->id,
            'slot_date' => now()->addDay()->toDateString(),
            'start_time' => '16:00:00',
            'end_time' => '17:00:00',
            'status' => 'available',
        ]);

        PromoCode::create([
            'code' => 'FREE100',
            'discount_percentage' => 100.00,
            'max_uses' => 5,
            'used_count' => 0,
        ]);

        $booking = $this->bookingService->createBooking($student, $slot->id, 'FREE100');

        $this->assertEquals(0.00, (float) $booking->net_paid);
        $this->assertEquals('booked', $slot->refresh()->status);
        $this->assertDatabaseCount('wallet_transactions', 0);
    }

    #[Test]
    public function cancelling_past_slot_booking_does_not_reopen_slot_while_future_slot_reopens(): void
    {
        $student = User::factory()->create();
        $student->assignRole('student');
        $teacher = User::factory()->create();
        $teacher->assignRole('teacher');

        $pastSlot = TeacherSlot::create([
            'teacher_id' => $teacher->id,
            'slot_date' => now()->subDay()->toDateString(),
            'start_time' => '10:00:00',
            'end_time' => '11:00:00',
            'status' => 'booked',
        ]);

        $pastBooking = Booking::create([
            'student_id' => $student->id,
            'teacher_id' => $teacher->id,
            'booked_by_id' => $student->id,
            'teacher_slot_id' => $pastSlot->id,
            'booking_date' => $pastSlot->slot_date,
            'session_price' => 100.00,
            'discount_amount' => 0.00,
            'net_paid' => 100.00,
            'status' => 'scheduled',
            'agora_channel' => 'taj_past_cancel',
        ]);

        $this->bookingService->cancelBooking($pastBooking, $student);

        $this->assertEquals('cancelled', $pastBooking->refresh()->status);
        $this->assertEquals('booked', $pastSlot->refresh()->status);
        $this->assertEquals(100.00, (float) $student->wallet->fresh()->balance);

        $futureSlot = TeacherSlot::create([
            'teacher_id' => $teacher->id,
            'slot_date' => now()->addDay()->toDateString(),
            'start_time' => '10:00:00',
            'end_time' => '11:00:00',
            'status' => 'booked',
        ]);

        $futureBooking = Booking::create([
            'student_id' => $student->id,
            'teacher_id' => $teacher->id,
            'booked_by_id' => $student->id,
            'teacher_slot_id' => $futureSlot->id,
            'booking_date' => $futureSlot->slot_date,
            'session_price' => 100.00,
            'discount_amount' => 0.00,
            'net_paid' => 100.00,
            'status' => 'scheduled',
            'agora_channel' => 'taj_future_cancel',
        ]);

        $this->bookingService->cancelBooking($futureBooking, $student);

        $this->assertEquals('available', $futureSlot->refresh()->status);
        $this->assertEquals(200.00, (float) $student->wallet->fresh()->balance);
    }

    #[Test]
    public function abandoning_past_slot_booking_does_not_reopen_slot(): void
    {
        $student = User::factory()->create();
        $student->assignRole('student');
        $teacher = User::factory()->create();
        $teacher->assignRole('teacher');

        $pastSlot = TeacherSlot::create([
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
            'teacher_slot_id' => $pastSlot->id,
            'booking_date' => $pastSlot->slot_date,
            'session_price' => 100.00,
            'discount_amount' => 0.00,
            'net_paid' => 100.00,
            'status' => 'in_progress',
            'agora_channel' => 'taj_past_abandon',
        ]);

        $this->bookingService->abandonBooking($booking);

        $this->assertEquals('abandoned', $booking->refresh()->status);
        $this->assertEquals('booked', $pastSlot->refresh()->status);
    }

    #[Test]
    public function deposit_once_rejects_zero_and_negative_amounts(): void
    {
        $user = User::factory()->create();

        foreach ([0.0, -50.0, 0.001] as $invalidAmount) {
            try {
                $this->walletService->depositOnce($user, $invalidAmount, 'Invalid', 'ref_'.$invalidAmount);
                $this->fail("Expected exception for amount {$invalidAmount}");
            } catch (Exception $e) {
                $this->assertSame('قيمة الإيداع يجب أن تكون أكبر من صفر.', $e->getMessage());
            }
        }

        $this->assertDatabaseCount('wallet_transactions', 0);
    }

    #[Test]
    public function process_transaction_enforces_non_zero_and_sign_to_type_consistency(): void
    {
        $user = User::factory()->create();
        $this->walletService->processTransaction($user, 100.00, 'deposit', 'Initial');

        try {
            $this->walletService->processTransaction($user, 0.0, 'deposit', 'Zero');
            $this->fail('Expected exception for zero transaction');
        } catch (Exception $e) {
            $this->assertSame('قيمة العملية المالية يجب أن لا تساوي صفراً.', $e->getMessage());
        }

        try {
            $this->walletService->processTransaction($user, 50.0, 'withdrawal', 'Positive withdrawal');
            $this->fail('Expected exception for positive withdrawal');
        } catch (Exception $e) {
            $this->assertSame('قيمة عمليات السحب يجب أن تكون سالبة.', $e->getMessage());
        }

        try {
            $this->walletService->processTransaction($user, -50.0, 'deposit', 'Negative deposit');
            $this->fail('Expected exception for negative deposit');
        } catch (Exception $e) {
            $this->assertSame('قيمة عمليات الإيداع يجب أن تكون موجبة.', $e->getMessage());
        }

        try {
            $this->walletService->processTransaction($user, 25.0, 'unknown_type', 'Bad type');
            $this->fail('Expected exception for unknown type');
        } catch (Exception $e) {
            $this->assertStringContainsString('نوع العملية المالية غير مدعوم', $e->getMessage());
        }

        $this->assertEquals(100.00, (float) $user->wallet->fresh()->balance);
    }

    #[Test]
    public function reconcile_balance_computes_exact_halalas_across_all_transaction_types(): void
    {
        $user = User::factory()->create();

        $this->walletService->processTransaction($user, 100.15, 'deposit', 'd1');
        $this->walletService->processTransaction($user, 20.10, 'wallet_topup', 't1');
        $this->walletService->processTransaction($user, 33.33, 'class_earnings', 'e1');
        $this->walletService->processTransaction($user, 10.02, 'refund', 'r1');
        $this->walletService->processTransaction($user, -40.25, 'withdrawal', 'w1');
        $this->walletService->processTransaction($user, -15.10, 'payout', 'p1');

        // 10015 + 2010 + 3333 + 1002 - 4025 - 1510 = 10825 halalas = 108.25 SAR
        $this->assertEquals(108.25, (float) $user->wallet->fresh()->balance);

        $report = $this->walletService->reconcileBalance($user);
        $this->assertTrue($report['is_reconciled']);
        $this->assertSame(108.25, $report['ledger_balance']);
        $this->assertSame(0.0, $report['discrepancy']);
    }

    #[Test]
    public function payment_confirmation_returns_authoritative_balance_and_restores_soft_deleted_wallet(): void
    {
        $user = User::factory()->create();
        $wallet = Wallet::create(['user_id' => $user->id, 'balance' => 10.00]);
        $wallet->delete();

        $result = app(PaymentConfirmationService::class)->confirmWalletTopup(
            'paid',
            5025,
            'SAR',
            ['type' => 'wallet_topup', 'user_id' => $user->id],
            'pay_phase4_1',
            'inv_phase4_1',
            $user->id,
            'manual'
        );

        $this->assertSame(PaymentConfirmationService::CREDITED, $result['status']);
        $this->assertSame(60.25, $result['balance']);
        $this->assertNull($wallet->fresh()->deleted_at);
    }

    #[Test]
    public function reconcile_balance_aggregates_fractional_halalas_in_single_sql_query(): void
    {
        $user = User::factory()->create();

        $this->walletService->processTransaction($user, 10.02, 'deposit', 'd_frac_1');
        $this->walletService->processTransaction($user, 33.33, 'class_earnings', 'e_frac_1');
        $this->walletService->processTransaction($user, 0.01, 'refund', 'r_frac_1');
        $this->walletService->processTransaction($user, 0.01, 'wallet_topup', 't_frac_1');
        $this->walletService->processTransaction($user, -0.01, 'withdrawal', 'w_frac_1');
        $this->walletService->processTransaction($user, -10.02, 'payout', 'p_frac_1');

        // 1002 + 3333 + 1 + 1 - 1 - 1002 = 3334 halalas = 33.34 SAR
        $this->assertEquals(33.34, (float) $user->wallet->fresh()->balance);

        $user->load('wallet');
        DB::flushQueryLog();
        DB::enableQueryLog();

        $report = $this->walletService->reconcileBalance($user);

        $queries = DB::getQueryLog();
        DB::disableQueryLog();

        $this->assertTrue($report['is_reconciled']);
        $this->assertSame(33.34, $report['ledger_balance']);
        $this->assertSame(0.0, $report['discrepancy']);
        $this->assertCount(1, $queries);
        $this->assertStringContainsString('SUM(ROUND(amount * 100))', $queries[0]['query']);
        $this->assertStringContainsString('group by', strtolower($queries[0]['query']));
    }
}

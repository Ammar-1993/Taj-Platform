<?php

namespace Tests\Feature;

use App\Enums\PayoutStatus;
use App\Enums\WalletTransactionType;
use App\Exceptions\DomainException;
use App\Exceptions\InsufficientBalanceException;
use App\Exceptions\InvalidBookingStateException;
use App\Exceptions\InvalidPayoutStateException;
use App\Exceptions\SlotUnavailableException;
use App\Exceptions\UnauthorizedBookingActionException;
use App\Jobs\ProvisionVirtualClassroom;
use App\Models\Booking;
use App\Models\GradeLevel;
use App\Models\PayoutRequest;
use App\Models\TeacherSlot;
use App\Models\User;
use App\Services\BookingService;
use App\Services\PayoutService;
use App\Services\WalletService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Queue;
use PHPUnit\Framework\Attributes\Test;
use Spatie\Permission\Models\Role;
use Tests\TestCase;

class Phase5EnumsAndDomainExceptionsTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        Queue::fake([ProvisionVirtualClassroom::class]);

        Role::firstOrCreate(['name' => 'student']);
        Role::firstOrCreate(['name' => 'teacher']);
        Role::firstOrCreate(['name' => 'admin']);
    }

    #[Test]
    public function wallet_transaction_type_enum_classifies_credits_and_debits_accurately(): void
    {
        foreach ([
            WalletTransactionType::DEPOSIT,
            WalletTransactionType::CLASS_EARNINGS,
            WalletTransactionType::WALLET_TOPUP,
            WalletTransactionType::REFUND,
        ] as $creditType) {
            $this->assertTrue($creditType->isCredit());
            $this->assertFalse($creditType->isDebit());
            $this->assertContains($creditType->value, WalletTransactionType::creditValues());
        }

        foreach ([
            WalletTransactionType::WITHDRAWAL,
            WalletTransactionType::PAYOUT,
        ] as $debitType) {
            $this->assertTrue($debitType->isDebit());
            $this->assertFalse($debitType->isCredit());
            $this->assertContains($debitType->value, WalletTransactionType::debitValues());
        }
    }

    #[Test]
    public function payout_status_enum_enforces_valid_state_transitions(): void
    {
        $this->assertTrue(PayoutStatus::PENDING->canTransitionTo(PayoutStatus::APPROVED));
        $this->assertTrue(PayoutStatus::PENDING->canTransitionTo(PayoutStatus::REJECTED));
        $this->assertFalse(PayoutStatus::PENDING->canTransitionTo(PayoutStatus::TRANSFERRED));

        $this->assertTrue(PayoutStatus::APPROVED->canTransitionTo(PayoutStatus::TRANSFERRED));
        $this->assertTrue(PayoutStatus::APPROVED->canTransitionTo(PayoutStatus::REJECTED));
        $this->assertFalse(PayoutStatus::APPROVED->canTransitionTo(PayoutStatus::PENDING));

        $this->assertFalse(PayoutStatus::REJECTED->canTransitionTo(PayoutStatus::APPROVED));
        $this->assertFalse(PayoutStatus::TRANSFERRED->canTransitionTo(PayoutStatus::REJECTED));
    }

    #[Test]
    public function domain_exceptions_carry_expected_http_status_codes(): void
    {
        $this->assertSame(400, (new InsufficientBalanceException)->statusCode());
        $this->assertSame(400, (new SlotUnavailableException)->statusCode());
        $this->assertSame(400, (new InvalidBookingStateException)->statusCode());
        $this->assertSame(400, (new InvalidPayoutStateException)->statusCode());
        $this->assertSame(403, (new UnauthorizedBookingActionException)->statusCode());
        $this->assertInstanceOf(DomainException::class, new InsufficientBalanceException);
    }

    #[Test]
    public function wallet_service_accepts_enum_and_throws_insufficient_balance_exception(): void
    {
        $user = User::factory()->create();
        $walletService = app(WalletService::class);

        $tx = $walletService->processTransaction($user, 50.00, WalletTransactionType::WALLET_TOPUP, 'Topup');
        $this->assertSame('wallet_topup', $tx->type);
        $this->assertTrue($tx->isCredit());

        $this->expectException(InsufficientBalanceException::class);
        $walletService->processTransaction($user, -100.00, WalletTransactionType::WITHDRAWAL, 'Overdraw');
    }

    #[Test]
    public function booking_service_throws_typed_domain_exceptions(): void
    {
        $bookingService = app(BookingService::class);
        $walletService = app(WalletService::class);

        $grade = GradeLevel::create(['name' => 'ثانوي', 'session_price' => 100.00, 'is_active' => true]);
        $student = User::factory()->create();
        $student->assignRole('student');
        $student->studentProfile()->create(['grade_level_id' => $grade->id]);
        $walletService->processTransaction($student, 200.00, WalletTransactionType::DEPOSIT, 'Initial');

        $teacher = User::factory()->create();
        $teacher->assignRole('teacher');

        $bookedSlot = TeacherSlot::create([
            'teacher_id' => $teacher->id,
            'slot_date' => now()->addDay()->toDateString(),
            'start_time' => '10:00:00',
            'end_time' => '11:00:00',
            'status' => 'booked',
        ]);

        try {
            $bookingService->createBooking($student, $bookedSlot->id);
            $this->fail('Expected SlotUnavailableException.');
        } catch (SlotUnavailableException $e) {
            $this->assertSame(400, $e->statusCode());
        }

        $booking = Booking::create([
            'student_id' => $student->id,
            'teacher_id' => $teacher->id,
            'booked_by_id' => $student->id,
            'teacher_slot_id' => $bookedSlot->id,
            'booking_date' => $bookedSlot->slot_date,
            'session_price' => 100.00,
            'discount_amount' => 0.00,
            'net_paid' => 100.00,
            'status' => 'scheduled',
            'agora_channel' => 'taj_phase5_test',
        ]);

        try {
            $bookingService->completeBooking($booking, $teacher);
            $this->fail('Expected InvalidBookingStateException.');
        } catch (InvalidBookingStateException $e) {
            $this->assertSame(400, $e->statusCode());
        }

        $stranger = User::factory()->create();
        $stranger->assignRole('student');

        try {
            $bookingService->cancelBooking($booking, $stranger);
            $this->fail('Expected UnauthorizedBookingActionException.');
        } catch (UnauthorizedBookingActionException $e) {
            $this->assertSame(403, $e->statusCode());
        }
    }

    #[Test]
    public function payout_service_throws_typed_domain_exceptions_and_updates_status_enum(): void
    {
        $teacher = User::factory()->create();
        $teacher->assignRole('teacher');
        $teacher->wallet()->create(['balance' => 10.00]);

        $payoutService = app(PayoutService::class);

        try {
            $payoutService->requestPayout($teacher, 50.00, 'Bank', 'SA1234567890123456789012');
            $this->fail('Expected InsufficientBalanceException.');
        } catch (InsufficientBalanceException $e) {
            $this->assertSame(400, $e->statusCode());
        }

        $payout = PayoutRequest::create([
            'user_id' => $teacher->id,
            'amount' => 50.00,
            'bank_name' => 'Bank',
            'iban' => 'SA1234567890123456789012',
            'status' => PayoutStatus::REJECTED->value,
        ]);

        $this->assertSame(PayoutStatus::REJECTED, $payout->statusEnum());

        $this->expectException(InvalidPayoutStateException::class);
        $payoutService->approvePayout($payout);
    }
}

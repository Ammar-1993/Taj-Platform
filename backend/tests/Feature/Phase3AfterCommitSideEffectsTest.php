<?php

namespace Tests\Feature;

use App\Events\BookingCreated;
use App\Events\WalletUpdated;
use App\Jobs\ProvisionVirtualClassroom;
use App\Models\Booking;
use App\Models\GradeLevel;
use App\Models\PayoutRequest;
use App\Models\TeacherSlot;
use App\Models\User;
use App\Notifications\NewBookingNotification;
use App\Notifications\PayoutApprovedNotification;
use App\Services\BookingService;
use App\Services\PayoutService;
use App\Services\WalletService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\Queue;
use PHPUnit\Framework\Attributes\Test;
use RuntimeException;
use Spatie\Permission\Models\Role;
use Tests\TestCase;

class Phase3AfterCommitSideEffectsTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        Role::firstOrCreate(['name' => 'student']);
        Role::firstOrCreate(['name' => 'teacher']);
        Role::firstOrCreate(['name' => 'admin']);
    }

    #[Test]
    public function wallet_updated_is_never_dispatched_when_outer_transaction_rolls_back_after_process_transaction(): void
    {
        Event::fake([WalletUpdated::class]);

        $user = User::factory()->create();
        $walletService = app(WalletService::class);
        $walletService->processTransaction($user, 100.00, 'deposit', 'Initial topup');
        Event::fake([WalletUpdated::class]);

        try {
            DB::transaction(function () use ($walletService, $user): void {
                $walletService->processTransaction($user, -40.00, 'withdrawal', 'Should rollback');
                throw new RuntimeException('Simulated outer failure');
            });
            $this->fail('Expected RuntimeException was not thrown.');
        } catch (RuntimeException $e) {
            $this->assertSame('Simulated outer failure', $e->getMessage());
        }

        Event::assertNotDispatched(WalletUpdated::class);
        $this->assertEquals(100.00, (float) $user->wallet->fresh()->balance);
        $this->assertDatabaseMissing('wallet_transactions', [
            'description' => 'Should rollback',
        ]);
    }

    #[Test]
    public function wallet_updated_is_never_dispatched_when_outer_transaction_rolls_back_after_deposit_once(): void
    {
        Event::fake([WalletUpdated::class]);

        $user = User::factory()->create();
        $walletService = app(WalletService::class);

        try {
            DB::transaction(function () use ($walletService, $user): void {
                $walletService->depositOnce($user, 250.00, 'Idempotent topup', 'tx_rollback_1');
                throw new RuntimeException('Simulated outer failure');
            });
            $this->fail('Expected RuntimeException was not thrown.');
        } catch (RuntimeException $e) {
            $this->assertSame('Simulated outer failure', $e->getMessage());
        }

        Event::assertNotDispatched(WalletUpdated::class);
        $this->assertDatabaseMissing('wallet_transactions', [
            'provider_reference' => 'tx_rollback_1',
        ]);
    }

    #[Test]
    public function committed_process_transaction_dispatches_wallet_updated_once(): void
    {
        Event::fake([WalletUpdated::class]);

        $user = User::factory()->create();
        app(WalletService::class)->processTransaction($user, 75.00, 'deposit', 'Committed topup');

        Event::assertDispatched(WalletUpdated::class, function (WalletUpdated $event) use ($user): bool {
            return $event->user->is($user) && abs($event->balance - 75.00) < 0.001;
        });
        Event::assertDispatchedTimes(WalletUpdated::class, 1);
    }

    #[Test]
    public function create_booking_side_effects_are_suppressed_on_outer_transaction_rollback(): void
    {
        Event::fake([WalletUpdated::class, BookingCreated::class]);
        Notification::fake();
        Queue::fake([ProvisionVirtualClassroom::class]);

        $grade = GradeLevel::create(['name' => 'ثانوي', 'session_price' => 100.00, 'is_active' => true]);
        $student = User::factory()->create();
        $student->assignRole('student');
        $student->studentProfile()->create(['grade_level_id' => $grade->id]);

        app(WalletService::class)->processTransaction($student, 200.00, 'deposit', 'Initial');
        Event::fake([WalletUpdated::class, BookingCreated::class]);

        $teacher = User::factory()->create();
        $teacher->assignRole('teacher');
        $slot = TeacherSlot::create([
            'teacher_id' => $teacher->id,
            'slot_date' => now()->addDay()->toDateString(),
            'start_time' => '10:00:00',
            'end_time' => '11:00:00',
            'status' => 'available',
        ]);

        try {
            DB::transaction(function () use ($student, $slot): void {
                app(BookingService::class)->createBooking($student, $slot->id);
                throw new RuntimeException('Outer booking rollback');
            });
            $this->fail('Expected RuntimeException was not thrown.');
        } catch (RuntimeException $e) {
            $this->assertSame('Outer booking rollback', $e->getMessage());
        }

        Event::assertNotDispatched(WalletUpdated::class);
        Event::assertNotDispatched(BookingCreated::class);
        Notification::assertNothingSentTo($teacher, NewBookingNotification::class);
        Queue::assertNothingPushed();

        $this->assertEquals('available', $slot->refresh()->status);
        $this->assertEquals(200.00, (float) $student->wallet->fresh()->balance);
        $this->assertDatabaseCount('bookings', 0);
    }

    #[Test]
    public function cancel_booking_does_not_clear_classroom_cache_tokens_when_outer_transaction_rolls_back(): void
    {
        Event::fake([WalletUpdated::class]);

        $student = User::factory()->create();
        $student->assignRole('student');

        $teacher = User::factory()->create();
        $teacher->assignRole('teacher');

        $slot = TeacherSlot::create([
            'teacher_id' => $teacher->id,
            'slot_date' => now()->addDay()->toDateString(),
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
            'status' => 'scheduled',
            'agora_channel' => 'taj_rollback_channel',
            'whiteboard_room_uuid' => 'wb_uuid_123',
        ]);

        Cache::put('whiteboard_token_wb_uuid_123_admin', 'cached_wb_token', now()->addHour());
        Cache::put("agora_token_{$booking->id}_{$teacher->id}", 'cached_agora_token', now()->addHour());

        try {
            DB::transaction(function () use ($booking, $student): void {
                app(BookingService::class)->cancelBooking($booking, $student);
                throw new RuntimeException('Outer cancel rollback');
            });
            $this->fail('Expected RuntimeException was not thrown.');
        } catch (RuntimeException $e) {
            $this->assertSame('Outer cancel rollback', $e->getMessage());
        }

        Event::assertNotDispatched(WalletUpdated::class);
        $this->assertSame('cached_wb_token', Cache::get('whiteboard_token_wb_uuid_123_admin'));
        $this->assertSame('cached_agora_token', Cache::get("agora_token_{$booking->id}_{$teacher->id}"));
        $this->assertEquals('scheduled', $booking->refresh()->status);
    }

    #[Test]
    public function payout_approval_does_not_send_notification_when_outer_transaction_rolls_back(): void
    {
        Notification::fake();

        $teacher = User::factory()->create();
        $teacher->assignRole('teacher');

        $payout = PayoutRequest::create([
            'user_id' => $teacher->id,
            'amount' => 150.00,
            'bank_name' => 'Al Rajhi',
            'iban' => 'SA1234567890123456789012',
            'status' => 'pending',
        ]);

        try {
            DB::transaction(function () use ($payout): void {
                app(PayoutService::class)->approvePayout($payout);
                throw new RuntimeException('Outer payout rollback');
            });
            $this->fail('Expected RuntimeException was not thrown.');
        } catch (RuntimeException $e) {
            $this->assertSame('Outer payout rollback', $e->getMessage());
        }

        Notification::assertNothingSentTo($teacher, PayoutApprovedNotification::class);
        $this->assertEquals('pending', $payout->refresh()->status);
    }

    #[Test]
    public function create_booking_isolates_post_commit_failures_and_still_dispatches_classroom_provisioning(): void
    {
        Queue::fake([ProvisionVirtualClassroom::class]);

        $grade = GradeLevel::create(['name' => 'ثانوي عزل', 'session_price' => 100.00, 'is_active' => true]);
        $student = User::factory()->create();
        $student->assignRole('student');
        $student->studentProfile()->create(['grade_level_id' => $grade->id]);
        app(WalletService::class)->processTransaction($student, 200.00, 'deposit', 'Initial');

        $teacher = User::factory()->create();
        $teacher->assignRole('teacher');
        $slot = TeacherSlot::create([
            'teacher_id' => $teacher->id,
            'slot_date' => now()->addDay()->toDateString(),
            'start_time' => '10:00:00',
            'end_time' => '11:00:00',
            'status' => 'available',
        ]);

        Notification::shouldReceive('send')
            ->once()
            ->andThrow(new RuntimeException('Simulated SMTP / Notification failure'));

        Event::listen(BookingCreated::class, static function (): void {
            throw new RuntimeException('Simulated Reverb broadcast disconnect');
        });

        $booking = app(BookingService::class)->createBooking($student, $slot->id);

        $this->assertInstanceOf(Booking::class, $booking);
        $this->assertDatabaseHas('bookings', [
            'id' => $booking->id,
            'status' => 'scheduled',
        ]);
        $this->assertEquals('booked', $slot->refresh()->status);
        $this->assertEquals(100.00, (float) $student->wallet->fresh()->balance);
        Queue::assertPushed(
            ProvisionVirtualClassroom::class,
            static fn (ProvisionVirtualClassroom $job): bool => $job->booking->id === $booking->id
        );
    }

    #[Test]
    public function wallet_and_payout_post_commit_failures_do_not_crash_committed_transactions(): void
    {
        Event::listen(WalletUpdated::class, static function (): void {
            throw new RuntimeException('Simulated Reverb WebSocket outage');
        });

        $teacher = User::factory()->create();
        $teacher->assignRole('teacher');

        $tx = app(WalletService::class)->processTransaction($teacher, 300.00, 'deposit', 'Resilient topup');
        $this->assertEquals(300.00, (float) $teacher->wallet->fresh()->balance);
        $this->assertDatabaseHas('wallet_transactions', ['id' => $tx->id]);

        $payout = PayoutRequest::create([
            'user_id' => $teacher->id,
            'amount' => 100.00,
            'bank_name' => 'Al Rajhi',
            'iban' => 'SA1234567890123456789012',
            'status' => 'pending',
        ]);

        Notification::shouldReceive('send')
            ->once()
            ->andThrow(new RuntimeException('Simulated payout notification failure'));

        $approved = app(PayoutService::class)->approvePayout($payout);

        $this->assertSame('approved', $approved->status);
        $this->assertDatabaseHas('payout_requests', [
            'id' => $payout->id,
            'status' => 'approved',
        ]);
    }
}

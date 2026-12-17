<?php

namespace App\Services;

use App\Enums\WalletTransactionType;
use App\Events\BookingCreated;
use App\Exceptions\DomainException;
use App\Exceptions\InvalidBookingStateException;
use App\Exceptions\SlotUnavailableException;
use App\Exceptions\UnauthorizedBookingActionException;
use App\Jobs\GenerateSessionSummaryJob;
use App\Jobs\ProvisionVirtualClassroom;
use App\Models\Booking;
use App\Models\PromoCode;
use App\Models\TeacherSlot;
use App\Models\User;
use App\Notifications\NewBookingNotification;
use App\Support\BookingStatus;
use Carbon\Carbon;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;

class BookingService
{
    public function __construct(
        protected WalletService $walletService,
        protected AgoraService $agoraService
    ) {}

    /**
     * إنشاء حجز جديد (عملية معقدة ومحمية ضد الحجز المزدوج)
     */
    public function createBooking(User $user, int $slotId, ?string $promoCode = null, ?int $childId = null)
    {
        if ($user->hasRole('parent')) {
            if (! $childId) {
                throw new DomainException('يجب تحديد الابن لحجز الحصة.');
            }

            $student = User::where('id', $childId)
                ->where('parent_id', $user->id)
                ->first();

            if (! $student) {
                throw new UnauthorizedBookingActionException('الابن المختار غير صالح أو لا يتبع لك.');
            }

            if (! $student->hasRole('student')) {
                throw new UnauthorizedBookingActionException('المستخدم المختار ليس حساب طالب صالح.');
            }

            $payer = $user; // الممول هو الأب
        } else {
            if ($childId !== null && (int) $childId !== (int) $user->id) {
                throw new UnauthorizedBookingActionException('غير مصرح لك بالحجز نيابة عن مستخدم آخر.');
            }

            if (! $user->hasRole('student')) {
                throw new UnauthorizedBookingActionException('عفواً، هذه الخدمة متاحة للطلاب وأولياء الأمور فقط.');
            }

            if ($user->parent_id !== null) {
                $profile = $user->studentProfile;
                if (! ($profile && $profile->can_book_independently)) {
                    throw new UnauthorizedBookingActionException('عفواً، حسابك غير مصرح له بالحجز والدفع المباشر. يرجى الطلب من ولي الأمر تفعيل الصلاحية.');
                }
            }

            $student = $user;
            $payer = $user;
        }

        return DB::transaction(function () use ($student, $payer, $slotId, $promoCode) {
            // قفل الموعد لمنع الحجز المزدوج
            $slot = TeacherSlot::where('id', $slotId)->lockForUpdate()->first();

            if (! $slot || $slot->status !== 'available') {
                throw new SlotUnavailableException('عفواً، هذا الموعد لم يعد متاحاً.');
            }

            // التأكد من أن الطالب لديه مرحلة دراسية محددة لمعرفة السعر
            $gradeLevel = $student->studentProfile->gradeLevel ?? null;
            if (! $gradeLevel) {
                throw new DomainException('يجب تحديد المرحلة الدراسية للطالب أولاً لمعرفة سعر الحصة.');
            }

            $sessionHalalas = (int) round(((float) $gradeLevel->session_price) * 100);
            $discountHalalas = 0;
            $promoId = null;

            if ($promoCode) {
                $promo = PromoCode::where('code', $promoCode)->lockForUpdate()->first();
                if (! $promo) {
                    throw new DomainException('كود الخصم المدخل غير صحيح.');
                }
                if ($promo->expires_at && $promo->expires_at->isPast()) {
                    throw new DomainException('عفواً، لقد انتهت صلاحية كود الخصم هذا.');
                }
                if ($promo->used_count >= $promo->max_uses) {
                    throw new DomainException('عفواً، تم استنفاد الحد الأقصى لاستخدام كود الخصم هذا.');
                }

                $discountHalalas = min(
                    (int) round(($sessionHalalas * (float) $promo->discount_percentage) / 100),
                    $sessionHalalas
                );
                $promo->increment('used_count');
                $promoId = $promo->id;
            }

            $netHalalas = $sessionHalalas - $discountHalalas;
            $sessionPrice = $sessionHalalas / 100;
            $discountAmount = $discountHalalas / 100;
            $netPrice = $netHalalas / 100;

            // 1. إنشاء الحجز باسم الطالب 🎓
            $booking = Booking::create([
                'student_id' => $student->id,
                'teacher_id' => $slot->teacher_id,
                'booked_by_id' => $payer->id, // توثيق من قام بالدفع
                'teacher_slot_id' => $slot->id,
                'promo_code_id' => $promoId,
                'booking_date' => $slot->slot_date ? ($slot->slot_date instanceof Carbon ? $slot->slot_date->toDateString() : (string) $slot->slot_date) : now()->toDateString(),
                'session_price' => $sessionPrice,
                'discount_amount' => $discountAmount,
                'net_paid' => $netPrice,
                'status' => BookingStatus::SCHEDULED,
                'agora_channel' => 'taj_'.bin2hex(random_bytes(16)),
            ]);

            // 2. تحديث حالة الموعد
            $slot->update(['status' => 'booked']);

            // 3. خصم المبلغ من الممول ذرياً داخل القفل مع ربط معرف الحجز ومرجع حتمي فريد 💰
            if ($netHalalas > 0) {
                $this->walletService->processTransaction(
                    $payer,
                    -$netPrice,
                    WalletTransactionType::WITHDRAWAL->value,
                    "خصم لحجز موعد رقم #{$slot->id} للطالب: {$student->name}",
                    $booking->id,
                    "booking_payment:{$booking->id}"
                );
            }

            // 4. تنفيذ الإشعار والبث والتجهيز المسبق للغرفة بعد التثبيت النهائي للمعاملة مع عزل الأخطاء
            DB::afterCommit(static function () use ($booking): void {
                try {
                    $booking->teacher->notify(new NewBookingNotification($booking));
                } catch (\Throwable $e) {
                    Log::warning("Failed to send NewBookingNotification for booking #{$booking->id}: ".$e->getMessage());
                }

                try {
                    event(new BookingCreated($booking));
                } catch (\Throwable $e) {
                    Log::warning("Failed to broadcast BookingCreated for booking #{$booking->id}: ".$e->getMessage());
                }

                try {
                    ProvisionVirtualClassroom::dispatch($booking);
                } catch (\Throwable $e) {
                    Log::warning("Failed to dispatch ProvisionVirtualClassroom for booking #{$booking->id}: ".$e->getMessage());
                }
            });

            return $booking;
        });
    }

    /**
     * إنهاء الحصة وتحويل الأرباح للمعلم (80% للمعلم)
     */
    public function completeBooking(Booking $booking, ?User $actor = null, ?string $note = null): Booking
    {
        return DB::transaction(function () use ($booking, $actor, $note) {
            $booking = Booking::where('id', $booking->id)->lockForUpdate()->firstOrFail();

            $isAdmin = $actor && $actor->hasRole('admin');
            if ($actor !== null) {
                $isBookingTeacher = (int) $actor->id === (int) $booking->teacher_id;

                if (! $isAdmin && ! $isBookingTeacher) {
                    throw new UnauthorizedBookingActionException('غير مصرح لك بإنهاء هذه الحصة.');
                }
            }

            if ($booking->status === BookingStatus::COMPLETED) {
                throw new InvalidBookingStateException('تم إغلاق هذه الحصة مسبقاً.');
            }

            if (in_array($booking->status, [BookingStatus::CANCELLED, BookingStatus::REFUNDED], true)) {
                throw new InvalidBookingStateException('لا يمكن إكمال هذه الحصة لأنها ملغاة.');
            }

            if ($booking->status === BookingStatus::ABANDONED && ! $isAdmin) {
                throw new InvalidBookingStateException('هذه الحصة معلقة لدى الإدارة ولا يمكن إكمالها إلا من قبل المشرف.');
            }

            if ($booking->status === BookingStatus::SCHEDULED) {
                throw new InvalidBookingStateException('لا يمكن إكمال الحصة قبل بدئها ودخول المعلم إلى الفصل.');
            }

            if (! BookingStatus::canTransition($booking->status, BookingStatus::COMPLETED)) {
                throw new InvalidBookingStateException("لا يمكن إكمال الحصة في حالتها الحالية ({$booking->status}).");
            }

            // 🔒 حماية النزاهة المالية: منع إكمال الحصة وصرف أرباحها قبل حلول وقتها الفعلي
            $sessionStart = $booking->getSessionStartTime();
            if ($sessionStart && now()->lessThan($sessionStart) && ! $isAdmin) {
                throw new InvalidBookingStateException('لا يمكن إكمال الحصة قبل حلول موعدها المحدد.');
            }

            // توزيع الأرباح: حساب بدقة الهللات استناداً إلى نسبة عمولة المنصة من الإعدادات
            $commissionRate = (float) config('taj.commission_rate', 0.20);
            $teacherShareRate = 1.0 - $commissionRate;
            $netPaidHalalas = (int) round(((float) $booking->net_paid) * 100);
            $teacherHalalas = (int) round($netPaidHalalas * $teacherShareRate);
            $platformHalalas = $netPaidHalalas - $teacherHalalas;
            $teacherShare = $teacherHalalas / 100;
            $platformShare = $platformHalalas / 100;

            $metadata = $booking->metadata ?? [];
            if ($note) {
                $metadata['admin_completion_note'] = $note;
            }
            if ($actor) {
                $metadata['completed_by_id'] = $actor->id;
            }
            $metadata['teacher_share'] = $teacherShare;
            $metadata['platform_share'] = $platformShare;
            $metadata['commission_rate'] = $commissionRate;

            $booking->update([
                'status' => BookingStatus::COMPLETED,
                'completed_at' => now(),
                'metadata' => $metadata,
            ]);

            if ($teacherHalalas > 0) {
                $this->walletService->depositOnce(
                    $booking->teacher,
                    $teacherShare,
                    'أرباح حصة منتهية رقم #'.$booking->id,
                    "booking_earnings:{$booking->id}",
                    [],
                    WalletTransactionType::CLASS_EARNINGS->value,
                    $booking->id
                );
            }

            // إزالة التوكنات وإطلاق مهمة الملخص بعد التثبيت النهائي للمعاملة
            DB::afterCommit(function () use ($booking): void {
                try {
                    $this->clearClassroomCacheTokens($booking);
                } catch (\Throwable $e) {
                    Log::warning("Failed to clear classroom cache tokens for booking #{$booking->id}: ".$e->getMessage());
                }

                try {
                    GenerateSessionSummaryJob::dispatch($booking);
                } catch (\Throwable $e) {
                    Log::warning("Failed to dispatch GenerateSessionSummaryJob for booking #{$booking->id}: ".$e->getMessage());
                }
            });

            return $booking;
        });
    }

    /**
     * إلغاء الحجز واسترجاع الأموال (Refund)
     */
    public function cancelBooking(Booking $booking, User $canceller, ?string $reason = null): Booking
    {
        return DB::transaction(function () use ($booking, $canceller, $reason) {
            $booking = Booking::where('id', $booking->id)->lockForUpdate()->firstOrFail();

            $isAdmin = $canceller->hasRole('admin');
            $isAuthorizedParticipant = (int) $canceller->id === (int) $booking->student_id
                || (int) $canceller->id === (int) $booking->teacher_id
                || (int) $canceller->id === (int) $booking->booked_by_id;

            if (! $isAdmin && ! $isAuthorizedParticipant) {
                throw new UnauthorizedBookingActionException('غير مصرح لك بإلغاء هذه الحصة.');
            }

            if (! in_array($booking->status, [BookingStatus::SCHEDULED, BookingStatus::IN_PROGRESS, BookingStatus::ABANDONED], true)
                || ! BookingStatus::canTransition($booking->status, BookingStatus::CANCELLED)) {
                throw new InvalidBookingStateException('لا يمكن إلغاء هذه الحصة في حالتها الحالية.');
            }

            if ($booking->status === BookingStatus::ABANDONED && ! $isAdmin) {
                throw new InvalidBookingStateException('هذه الحصة معلقة لدى الإدارة ولا يمكن إلغاؤها إلا من قبل المشرف.');
            }

            $metadata = $booking->metadata ?? [];
            if ($reason) {
                $metadata['cancellation_reason'] = $reason;
            }
            $metadata['cancelled_by_id'] = $canceller->id;
            $metadata['cancelled_at'] = now()->toIso8601String();

            // 1. تغيير حالة الحجز
            $booking->update([
                'status' => BookingStatus::CANCELLED,
                'metadata' => $metadata,
            ]);

            // 2. إعادة الموعد ليكون متاحاً فقط إذا كان موعده في المستقبل
            $this->releaseFutureSlotIfApplicable($booking);

            // 3. استرجاع المبلغ لممول الحصة بشكل Idempotent 💰
            $netPaidHalalas = (int) round(((float) $booking->net_paid) * 100);
            $payer = User::find($booking->booked_by_id);
            if ($payer && $netPaidHalalas > 0) {
                $this->walletService->depositOnce(
                    $payer,
                    $netPaidHalalas / 100,
                    "استرجاع مالي لإلغاء الحصة رقم #{$booking->id} مع الأستاذ {$booking->teacher->name}",
                    "booking_refund:{$booking->id}",
                    [],
                    WalletTransactionType::REFUND->value,
                    $booking->id
                );
            }

            // 4. إزالة جميع توكنز الفصل الافتراضي (Agora + RTM + السبورة) من الكاش بعد التثبيت النهائي
            DB::afterCommit(function () use ($booking): void {
                try {
                    $this->clearClassroomCacheTokens($booking);
                } catch (\Throwable $e) {
                    Log::warning("Failed to clear classroom cache tokens for cancelled booking #{$booking->id}: ".$e->getMessage());
                }
            });

            return $booking;
        });
    }

    /**
     * يمسح كل توكنات الوصول للفصل الافتراضي المرتبطة بحجز معين من الكاش:
     * Agora RTC، Agora RTM، وتوكنات السبورة التفاعلية (Netless).
     * يُستخدم عند إلغاء الحجز أو عند إغلاق حصة مهجورة تلقائياً.
     */
    private function clearClassroomCacheTokens(Booking $booking): void
    {
        $this->agoraService->invalidateTokens(
            $booking->agora_channel ?? '',
            $booking->teacher_id,
            $booking->student_id,
            $booking->id
        );

        if ($booking->whiteboard_room_uuid) {
            Cache::forget("whiteboard_token_{$booking->whiteboard_room_uuid}_admin");
            Cache::forget("whiteboard_token_{$booking->whiteboard_room_uuid}_reader");
        }
    }

    /**
     * يُعيد الموعد إلى متاح فقط إذا كان وقت بدئه لا يزال في المستقبل.
     */
    private function releaseFutureSlotIfApplicable(Booking $booking): void
    {
        $slotStart = $booking->getSessionStartTime();
        if ($slotStart && $slotStart->isFuture() && ! $booking->teacherSlot?->trashed()) {
            $booking->teacherSlot?->update(['status' => 'available']);
        }
    }

    /**
     * يُغلق حصة عالقة في in_progress دون أي نبضة حياة حديثة.
     * لا يُطلق أي معاملة مالية — فقط يُنهي حالة الحجز ويحرر الموعد المستقبلي ويمسح التوكنات.
     */
    public function abandonBooking(Booking $booking): Booking
    {
        return DB::transaction(function () use ($booking) {
            $booking = Booking::where('id', $booking->id)->lockForUpdate()->firstOrFail();

            // إعادة الفحص داخل القفل: قد تكون اكتملت أو أُلغيت بين لحظة الاستعلام وهذه اللحظة
            if ($booking->status !== BookingStatus::IN_PROGRESS) {
                return $booking;
            }

            $booking->update(['status' => BookingStatus::ABANDONED]);
            $this->releaseFutureSlotIfApplicable($booking);

            DB::afterCommit(function () use ($booking): void {
                try {
                    $this->clearClassroomCacheTokens($booking);
                } catch (\Throwable $e) {
                    Log::warning("Failed to clear classroom cache tokens for abandoned booking #{$booking->id}: ".$e->getMessage());
                }
            });

            return $booking;
        });
    }
}

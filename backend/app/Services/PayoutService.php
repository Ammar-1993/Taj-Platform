<?php

namespace App\Services;

use App\Enums\PayoutStatus;
use App\Enums\WalletTransactionType;
use App\Exceptions\DomainException;
use App\Exceptions\InsufficientBalanceException;
use App\Exceptions\InvalidPayoutStateException;
use App\Models\PayoutRequest;
use App\Models\User;
use App\Notifications\PayoutApprovedNotification;
use App\Notifications\PayoutProcessedNotification;
use App\Notifications\PayoutRejectedNotification;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;

class PayoutService
{
    protected WalletService $walletService;

    public function __construct(WalletService $walletService)
    {
        $this->walletService = $walletService;
    }

    /**
     * إنشاء طلب سحب جديد وتجميد رصيد المحفظة داخل معاملة ذرية متزامنة.
     *
     * @throws DomainException
     */
    public function requestPayout(User $user, float $amount, string $bankName, string $iban): PayoutRequest
    {
        if (! $user->hasRole('teacher')) {
            throw new DomainException('عذراً، هذه الخدمة متاحة للمعلمين فقط.', 403);
        }

        // احتساب المبلغ بدقة الهللات لمنع عيوب الفاصلة العائمة
        $amountHalalas = (int) round($amount * 100);
        if ($amountHalalas <= 0) {
            throw new InvalidPayoutStateException('يجب أن يكون مبلغ السحب أكبر من صفر.');
        }
        $normalizedAmount = $amountHalalas / 100;

        return DB::transaction(function () use ($user, $normalizedAmount, $bankName, $iban) {
            // قفل سجل المحفظة لمنع السحب المتزامن
            $wallet = $user->wallet()->lockForUpdate()->first();

            $balanceHalalas = $wallet ? (int) round(((float) $wallet->balance) * 100) : 0;
            $requestHalalas = (int) round($normalizedAmount * 100);

            if (! $wallet || $balanceHalalas < $requestHalalas) {
                throw new InsufficientBalanceException('رصيدك الحالي غير كافٍ لسحب هذا المبلغ.');
            }

            // إنشاء سجل طلب السحب
            $payout = PayoutRequest::create([
                'user_id' => $user->id,
                'amount' => $normalizedAmount,
                'bank_name' => $bankName,
                'iban' => $iban,
                'status' => PayoutStatus::PENDING->value,
            ]);

            // تجميد الرصيد من المحفظة مع مرجع فريد
            $this->walletService->processTransaction(
                $user,
                -$normalizedAmount,
                WalletTransactionType::WITHDRAWAL,
                'تجميد رصيد لطلب سحب أرباح رقم #'.$payout->id,
                null,
                "payout_freeze:{$payout->id}"
            );

            return $payout;
        });
    }

    /**
     * اعتماد طلب السحب (موافقة مبدئية) بأمان وتحقق ذري من الحالة.
     *
     * @throws InvalidPayoutStateException
     */
    public function approvePayout(PayoutRequest|int $payout): PayoutRequest
    {
        $payoutId = $payout instanceof PayoutRequest ? $payout->id : $payout;

        return DB::transaction(function () use ($payoutId) {
            /** @var PayoutRequest $lockedPayout */
            $lockedPayout = PayoutRequest::where('id', $payoutId)->lockForUpdate()->firstOrFail();

            $currentStatus = PayoutStatus::tryFrom((string) $lockedPayout->status);
            if ($currentStatus !== PayoutStatus::PENDING || ! $currentStatus->canTransitionTo(PayoutStatus::APPROVED)) {
                throw new InvalidPayoutStateException("لا يمكن اعتماد طلب السحب في حالته الحالية ({$lockedPayout->status}). يجب أن يكون معلقاً.");
            }

            $lockedPayout->update(['status' => PayoutStatus::APPROVED->value]);

            DB::afterCommit(static function () use ($lockedPayout): void {
                try {
                    $lockedPayout->user->notify(new PayoutApprovedNotification($lockedPayout));
                } catch (\Throwable $e) {
                    Log::warning("Failed to send PayoutApprovedNotification for payout #{$lockedPayout->id}: ".$e->getMessage());
                }
            });

            return $lockedPayout;
        });
    }

    /**
     * رفض طلب السحب وإرجاع الرصيد بشكل ذري وغير قابل للتكرار (Idempotent Refund).
     *
     * @throws InvalidPayoutStateException
     */
    public function rejectPayout(PayoutRequest|int $payout, string $adminNotes): PayoutRequest
    {
        $payoutId = $payout instanceof PayoutRequest ? $payout->id : $payout;

        return DB::transaction(function () use ($payoutId, $adminNotes) {
            /** @var PayoutRequest $lockedPayout */
            $lockedPayout = PayoutRequest::where('id', $payoutId)->lockForUpdate()->firstOrFail();

            $currentStatus = PayoutStatus::tryFrom((string) $lockedPayout->status);

            if ($currentStatus === PayoutStatus::REJECTED) {
                throw new InvalidPayoutStateException('تم رفض هذا الطلب وإرجاع رصيده مسبقاً.');
            }

            if ($currentStatus === PayoutStatus::TRANSFERRED) {
                throw new InvalidPayoutStateException('لا يمكن رفض طلب تم تحويله بنكياً بالفعل.');
            }

            if (! $currentStatus || ! $currentStatus->canTransitionTo(PayoutStatus::REJECTED)) {
                throw new InvalidPayoutStateException("لا يمكن رفض طلب بحالته الحالية ({$lockedPayout->status}).");
            }

            $lockedPayout->update([
                'status' => PayoutStatus::REJECTED->value,
                'admin_notes' => $adminNotes,
            ]);

            // إرجاع الرصيد بشكل Idempotent بمرجع فريد يمنع أي تكرار نهائياً
            $refundReference = "payout_refund:{$lockedPayout->id}";
            $this->walletService->depositOnce(
                $lockedPayout->user,
                (float) $lockedPayout->amount,
                'استرجاع مبلغ طلب سحب مرفوض. السبب: '.$adminNotes,
                $refundReference,
                [],
                WalletTransactionType::REFUND
            );

            DB::afterCommit(static function () use ($lockedPayout, $adminNotes): void {
                try {
                    $lockedPayout->user->notify(new PayoutRejectedNotification($lockedPayout, $adminNotes));
                } catch (\Throwable $e) {
                    Log::warning("Failed to send PayoutRejectedNotification for payout #{$lockedPayout->id}: ".$e->getMessage());
                }
            });

            return $lockedPayout;
        });
    }

    /**
     * تأكيد التحويل البنكي وإغلاق الطلب.
     *
     * @throws InvalidPayoutStateException
     */
    public function markAsTransferred(PayoutRequest|int $payout): PayoutRequest
    {
        $payoutId = $payout instanceof PayoutRequest ? $payout->id : $payout;

        return DB::transaction(function () use ($payoutId) {
            /** @var PayoutRequest $lockedPayout */
            $lockedPayout = PayoutRequest::where('id', $payoutId)->lockForUpdate()->firstOrFail();

            $currentStatus = PayoutStatus::tryFrom((string) $lockedPayout->status);

            if ($currentStatus === PayoutStatus::TRANSFERRED) {
                return $lockedPayout;
            }

            if (! $currentStatus || ! $currentStatus->canTransitionTo(PayoutStatus::TRANSFERRED)) {
                throw new InvalidPayoutStateException("لا يمكن تحويل طلب السحب في حالته الحالية ({$lockedPayout->status}). يجب أن يكون معتمداً أولاً.");
            }

            $lockedPayout->update([
                'status' => PayoutStatus::TRANSFERRED->value,
            ]);

            DB::afterCommit(static function () use ($lockedPayout): void {
                try {
                    $lockedPayout->user->notify(new PayoutProcessedNotification($lockedPayout));
                } catch (\Throwable $e) {
                    Log::warning("Failed to send PayoutProcessedNotification for payout #{$lockedPayout->id}: ".$e->getMessage());
                }
            });

            return $lockedPayout;
        });
    }
}

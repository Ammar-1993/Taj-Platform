<?php

namespace App\Services;

use App\Enums\WalletTransactionType;
use App\Events\WalletUpdated;
use App\Exceptions\DomainException;
use App\Exceptions\InsufficientBalanceException;
use App\Models\User;
use App\Models\Wallet;
use App\Models\WalletTransaction;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;

class WalletService
{
    /**
     * معالجة أي عملية مالية (إيداع أو سحب) بأمان تام مع التحقق بالهللات
     */
    public function processTransaction(
        User $user,
        float $amount,
        WalletTransactionType|string $type,
        string $description,
        ?int $bookingId = null,
        ?string $providerReference = null
    ): WalletTransaction {
        $amountHalalas = (int) round($amount * 100);
        if ($amountHalalas === 0) {
            throw new DomainException('قيمة العملية المالية يجب أن لا تساوي صفراً.');
        }

        $rawType = $type instanceof WalletTransactionType ? $type->value : $type;
        $txType = $type instanceof WalletTransactionType ? $type : WalletTransactionType::tryFrom($type);

        if (! $txType) {
            throw new DomainException("نوع العملية المالية غير مدعوم ({$rawType}).");
        }

        if ($txType->isCredit()) {
            if ($amountHalalas <= 0) {
                throw new DomainException('قيمة عمليات الإيداع يجب أن تكون موجبة.');
            }
        } elseif ($txType->isDebit()) {
            if ($amountHalalas >= 0) {
                throw new DomainException('قيمة عمليات السحب يجب أن تكون سالبة.');
            }
        }

        return DB::transaction(function () use ($user, $amountHalalas, $txType, $description, $bookingId, $providerReference) {
            // lockForUpdate يمنع أي عملية أخرى من تعديل رصيد هذا المستخدم حتى تنتهي هذه العملية
            $wallet = $this->lockOrCreateWallet($user);

            // احتساب الرصيد بالهللات لتجنب مشاكل دقة الفاصلة العائمة
            $currentHalalas = (int) round(((float) $wallet->balance) * 100);
            $newHalalas = $currentHalalas + $amountHalalas;

            if ($newHalalas < 0) {
                throw new InsufficientBalanceException('عفواً، رصيد المحفظة غير كافٍ لإتمام العملية.');
            }

            $wallet->balance = $newHalalas / 100;
            $wallet->save();
            $newBalance = (float) $wallet->balance;

            // تسجيل الحركة المالية كقيمة مطلقة (موجبة دائماً في السجل)
            $transaction = $wallet->transactions()->create([
                'booking_id' => $bookingId,
                'amount' => abs($amountHalalas) / 100,
                'type' => $txType->value,
                'description' => $description,
                'provider_reference' => $providerReference,
            ]);
            $transaction->setRelation('wallet', $wallet);

            // بث حدث تحديث المحفظة لحظياً عبر WebSockets بعد التثبيت النهائي للمعاملة
            DB::afterCommit(static function () use ($user, $newBalance, $transaction): void {
                try {
                    event(new WalletUpdated($user, $newBalance, $transaction));
                } catch (\Throwable $e) {
                    Log::warning("Failed to broadcast WalletUpdated for user #{$user->id}: ".$e->getMessage());
                }
            });

            return $transaction;
        });
    }

    /**
     * إيداع مرتبط بمرجع دفع خارجي فريد (Idempotent). يعيد null إذا سبق تنفيذ هذه الدفعة.
     *
     * @param  array<int, string>  $legacyIds  معرّفات دفع قديمة قد تكون سُجلت نصياً في الوصف قبل إضافة provider_reference
     */
    public function depositOnce(
        User $user,
        float $amount,
        string $description,
        string $providerReference,
        array $legacyIds = [],
        WalletTransactionType|string $type = WalletTransactionType::DEPOSIT,
        ?int $bookingId = null
    ): ?WalletTransaction {
        $amountHalalas = (int) round($amount * 100);
        if ($amountHalalas <= 0) {
            throw new DomainException('قيمة الإيداع يجب أن تكون أكبر من صفر.');
        }

        $rawType = $type instanceof WalletTransactionType ? $type->value : $type;
        $txType = $type instanceof WalletTransactionType ? $type : WalletTransactionType::tryFrom($type);

        if (! $txType || ! $txType->isCredit()) {
            throw new DomainException("نوع عملية الإيداع غير صالح ({$rawType}).");
        }

        try {
            return DB::transaction(function () use ($user, $amountHalalas, $description, $providerReference, $legacyIds, $txType, $bookingId) {
                $wallet = $this->lockOrCreateWallet($user);

                if (WalletTransaction::where('provider_reference', $providerReference)->exists()) {
                    return null;
                }

                foreach (array_filter($legacyIds) as $legacyId) {
                    $escaped = str_replace(['!', '%', '_'], ['!!', '!%', '!_'], $legacyId);
                    $legacyExists = WalletTransaction::where('wallet_id', $wallet->id)
                        ->where('type', $txType->value)
                        ->whereRaw("description LIKE ? ESCAPE '!'", ['%'.$escaped.'%'])
                        ->exists();

                    if ($legacyExists) {
                        return null;
                    }
                }

                // احتساب الرصيد بالهللات
                $currentHalalas = (int) round(((float) $wallet->balance) * 100);
                $wallet->balance = ($currentHalalas + $amountHalalas) / 100;
                $wallet->save();
                $newBalance = (float) $wallet->balance;

                $transaction = $wallet->transactions()->create([
                    'booking_id' => $bookingId,
                    'amount' => $amountHalalas / 100,
                    'type' => $txType->value,
                    'description' => $description,
                    'provider_reference' => $providerReference,
                ]);
                $transaction->setRelation('wallet', $wallet);

                DB::afterCommit(static function () use ($user, $newBalance, $transaction): void {
                    try {
                        event(new WalletUpdated($user, $newBalance, $transaction));
                    } catch (\Throwable $e) {
                        Log::warning("Failed to broadcast WalletUpdated for user #{$user->id}: ".$e->getMessage());
                    }
                });

                return $transaction;
            });
        } catch (UniqueConstraintViolationException) {
            // سباق تزامن: عملية أخرى سجّلت نفس المرجع قبلنا (تم التراجع عن تعديل الرصيد تلقائياً)
            return null;
        }
    }

    /**
     * مطابقة وتدقيق رصيد المحفظة مع سجل الحركات المالية (Ledger Reconciliation)
     *
     * @return array{user_id: int, wallet_id: ?int, previous_balance: float, current_balance: float, ledger_balance: float, discrepancy: float, is_reconciled: bool, was_corrected: bool}
     */
    public function reconcileBalance(User $user, bool $autoCorrect = false): array
    {
        $wallet = $user->wallet;
        if (! $wallet) {
            return [
                'user_id' => $user->id,
                'wallet_id' => null,
                'previous_balance' => 0.00,
                'current_balance' => 0.00,
                'ledger_balance' => 0.00,
                'discrepancy' => 0.00,
                'is_reconciled' => true,
                'was_corrected' => false,
            ];
        }

        if ($autoCorrect) {
            return DB::transaction(function () use ($user, $wallet) {
                // قفل صف المحفظة المستهدفة حصراً برقمها التعريفي لمنع التضارب
                /** @var Wallet $lockedWallet */
                $lockedWallet = Wallet::whereKey($wallet->id)->lockForUpdate()->firstOrFail();

                $ledgerHalalas = $this->calculateLedgerHalalas($lockedWallet);
                $previousHalalas = (int) round(((float) $lockedWallet->balance) * 100);
                $discrepancyHalalas = $previousHalalas - $ledgerHalalas;

                $ledgerBalance = (float) ($ledgerHalalas / 100);
                $previousBalance = (float) ($previousHalalas / 100);
                $discrepancy = (float) ($discrepancyHalalas / 100);
                $wasCorrected = false;

                if ($discrepancyHalalas !== 0) {
                    $lockedWallet->balance = $ledgerBalance;
                    $lockedWallet->save();
                    $wasCorrected = true;
                }

                return [
                    'user_id' => $user->id,
                    'wallet_id' => $lockedWallet->id,
                    'previous_balance' => $previousBalance,
                    'current_balance' => $wasCorrected ? $ledgerBalance : $previousBalance,
                    'ledger_balance' => $ledgerBalance,
                    'discrepancy' => $discrepancy,
                    'is_reconciled' => true,
                    'was_corrected' => $wasCorrected,
                ];
            });
        }

        // وضع الفحص فقط (Dry-run / Inspection)
        $ledgerHalalas = $this->calculateLedgerHalalas($wallet);
        $currentHalalas = (int) round(((float) $wallet->balance) * 100);
        $discrepancyHalalas = $currentHalalas - $ledgerHalalas;

        $ledgerBalance = (float) ($ledgerHalalas / 100);
        $currentBalance = (float) ($currentHalalas / 100);
        $discrepancy = (float) ($discrepancyHalalas / 100);

        return [
            'user_id' => $user->id,
            'wallet_id' => $wallet->id,
            'previous_balance' => $currentBalance,
            'current_balance' => $currentBalance,
            'ledger_balance' => $ledgerBalance,
            'discrepancy' => $discrepancy,
            'is_reconciled' => $discrepancyHalalas === 0,
            'was_corrected' => false,
        ];
    }

    /**
     * قفل محفظة المستخدم أو إنشاؤها بأمان ضد سباق التزامن (Race-safe).
     */
    protected function lockOrCreateWallet(User $user): Wallet
    {
        $wallet = Wallet::where('user_id', $user->id)->lockForUpdate()->first();
        if ($wallet) {
            return $wallet;
        }

        $trashed = Wallet::withTrashed()->where('user_id', $user->id)->lockForUpdate()->first();
        if ($trashed) {
            $trashed->restore();

            return $trashed;
        }

        try {
            Wallet::create([
                'user_id' => $user->id,
                'balance' => 0.00,
            ]);
        } catch (UniqueConstraintViolationException) {
            // عملية متزامنة أنشأت المحفظة للتو؛ نعيد قراءتها مع القفل أدناه
        }

        return Wallet::where('user_id', $user->id)->lockForUpdate()->firstOrFail();
    }

    /**
     * احتساب رصيد دفتر الأستاذ بالهللات الصحيحة دون أي انحراف عشري.
     */
    protected function calculateLedgerHalalas(Wallet $wallet): int
    {
        $totalsByType = $wallet->transactions()
            ->selectRaw('type, SUM(ROUND(amount * 100)) as total_halalas')
            ->groupBy('type')
            ->pluck('total_halalas', 'type');

        $totalHalalas = 0;

        foreach ($totalsByType as $type => $rawHalalas) {
            $halalas = (int) round((float) $rawHalalas);
            $txType = WalletTransactionType::tryFrom((string) $type);

            if ($txType?->isCredit()) {
                $totalHalalas += $halalas;
            } elseif ($txType?->isDebit()) {
                $totalHalalas -= $halalas;
            }
        }

        return $totalHalalas;
    }
}

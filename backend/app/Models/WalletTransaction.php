<?php

namespace App\Models;

use App\Enums\WalletTransactionType;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;

class WalletTransaction extends Model
{
    protected $guarded = ['id'];

    protected function casts(): array
    {
        return [
            'amount' => 'decimal:2',
        ];
    }

    public const TYPE_DEPOSIT = 'deposit';

    public const TYPE_CLASS_EARNINGS = 'class_earnings';

    public const TYPE_WALLET_TOPUP = 'wallet_topup';

    public const TYPE_REFUND = 'refund';

    public const TYPE_WITHDRAWAL = 'withdrawal';

    public const TYPE_PAYOUT = 'payout';

    public const CREDIT_TYPES = [
        self::TYPE_DEPOSIT,
        self::TYPE_CLASS_EARNINGS,
        self::TYPE_WALLET_TOPUP,
        self::TYPE_REFUND,
    ];

    public const DEBIT_TYPES = [
        self::TYPE_WITHDRAWAL,
        self::TYPE_PAYOUT,
    ];

    protected static function booted(): void
    {
        static::saved(function (WalletTransaction $transaction) {
            DB::afterCommit(static function (): void {
                try {
                    if (Cache::supportsTags()) {
                        Cache::tags(['parent_dashboard'])->flush();
                    }
                } catch (\Throwable $e) {
                    Log::warning('Failed to clear parent_dashboard cache after WalletTransaction save: '.$e->getMessage());
                }
            });
        });

        static::updating(function (WalletTransaction $transaction) {
            throw new \LogicException('سجلات الحركات المالية (WalletTransaction) ثابتة محاسبياً وغير قابلة للتعديل.');
        });

        static::deleting(function (WalletTransaction $transaction) {
            throw new \LogicException('سجلات الحركات المالية (WalletTransaction) ثابتة محاسبياً وغير قابلة للحذف.');
        });
    }

    public function isCredit(): bool
    {
        return WalletTransactionType::tryFrom((string) $this->type)?->isCredit() ?? false;
    }

    public function isDebit(): bool
    {
        return WalletTransactionType::tryFrom((string) $this->type)?->isDebit() ?? false;
    }

    public function wallet(): BelongsTo
    {
        return $this->belongsTo(Wallet::class);
    }

    public function booking(): BelongsTo
    {
        return $this->belongsTo(Booking::class);
    }
}

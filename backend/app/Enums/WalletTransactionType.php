<?php

namespace App\Enums;

enum WalletTransactionType: string
{
    case DEPOSIT = 'deposit';
    case CLASS_EARNINGS = 'class_earnings';
    case WALLET_TOPUP = 'wallet_topup';
    case REFUND = 'refund';
    case WITHDRAWAL = 'withdrawal';
    case PAYOUT = 'payout';

    public function isCredit(): bool
    {
        return in_array($this, [
            self::DEPOSIT,
            self::CLASS_EARNINGS,
            self::WALLET_TOPUP,
            self::REFUND,
        ], true);
    }

    public function isDebit(): bool
    {
        return in_array($this, [
            self::WITHDRAWAL,
            self::PAYOUT,
        ], true);
    }

    /**
     * @return array<int, string>
     */
    public static function creditValues(): array
    {
        return [
            self::DEPOSIT->value,
            self::CLASS_EARNINGS->value,
            self::WALLET_TOPUP->value,
            self::REFUND->value,
        ];
    }

    /**
     * @return array<int, string>
     */
    public static function debitValues(): array
    {
        return [
            self::WITHDRAWAL->value,
            self::PAYOUT->value,
        ];
    }
}

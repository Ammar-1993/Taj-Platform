<?php

namespace App\Enums;

enum PayoutStatus: string
{
    case PENDING = 'pending';
    case APPROVED = 'approved';
    case REJECTED = 'rejected';
    case TRANSFERRED = 'transferred';

    public function canTransitionTo(self $next): bool
    {
        return match ($this) {
            self::PENDING => in_array($next, [self::APPROVED, self::REJECTED], true),
            self::APPROVED => in_array($next, [self::TRANSFERRED, self::REJECTED], true),
            self::REJECTED, self::TRANSFERRED => false,
        };
    }

    public function label(): string
    {
        return match ($this) {
            self::PENDING => 'قيد المراجعة',
            self::APPROVED => 'معتمد',
            self::REJECTED => 'مرفوض',
            self::TRANSFERRED => 'تم التحويل',
        };
    }
}

<?php

namespace App\Exceptions;

use Throwable;

class UnauthorizedBookingActionException extends DomainException
{
    public function __construct(
        string $message = 'غير مصرح لك بتنفيذ هذا الإجراء على الحجز.',
        int $statusCode = 403,
        int $code = 0,
        ?Throwable $previous = null
    ) {
        parent::__construct($message, $statusCode, $code, $previous);
    }
}

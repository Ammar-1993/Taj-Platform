<?php

namespace App\Exceptions;

use Throwable;

class SlotUnavailableException extends DomainException
{
    public function __construct(
        string $message = 'عفواً، هذا الموعد لم يعد متاحاً.',
        int $statusCode = 400,
        int $code = 0,
        ?Throwable $previous = null
    ) {
        parent::__construct($message, $statusCode, $code, $previous);
    }
}

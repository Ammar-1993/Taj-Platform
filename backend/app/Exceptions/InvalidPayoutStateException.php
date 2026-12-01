<?php

namespace App\Exceptions;

use Throwable;

class InvalidPayoutStateException extends DomainException
{
    public function __construct(
        string $message = 'حالة طلب السحب غير صالحة لهذه العملية.',
        int $statusCode = 400,
        int $code = 0,
        ?Throwable $previous = null
    ) {
        parent::__construct($message, $statusCode, $code, $previous);
    }
}

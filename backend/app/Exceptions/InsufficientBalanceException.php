<?php

namespace App\Exceptions;

use Throwable;

class InsufficientBalanceException extends DomainException
{
    public function __construct(
        string $message = 'عفواً، رصيد المحفظة غير كافٍ لإتمام العملية.',
        int $statusCode = 400,
        int $code = 0,
        ?Throwable $previous = null
    ) {
        parent::__construct($message, $statusCode, $code, $previous);
    }
}

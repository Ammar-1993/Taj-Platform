<?php

namespace App\Exceptions;

use Exception;
use Throwable;

class DomainException extends Exception
{
    protected int $statusCode;

    public function __construct(
        string $message = '',
        int $statusCode = 400,
        int $code = 0,
        ?Throwable $previous = null
    ) {
        parent::__construct($message, $code, $previous);
        $this->statusCode = $statusCode;
    }

    public function statusCode(): int
    {
        return $this->statusCode;
    }
}

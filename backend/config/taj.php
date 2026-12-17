<?php

return [
    /*
    |--------------------------------------------------------------------------
    | Platform Commission Rate
    |--------------------------------------------------------------------------
    |
    | Fractional platform fee deducted from `net_paid` upon booking completion
    | (e.g., 0.20 = 20% platform commission, 80% teacher earnings share).
    |
    */
    'commission_rate' => (float) env('TAJ_COMMISSION_RATE', 0.20),
];

<?php

namespace App\Filament\Widgets;

use Filament\Widgets\Widget;

class TajAccountWidget extends Widget
{
    protected static ?int $sort = -3;

    protected static bool $isLazy = false;

    protected static string $view = 'filament.widgets.taj-account-widget';
}

<?php

namespace App\Filament\Widgets;

use Filament\Widgets\Widget;

class TajInfoWidget extends Widget
{
    protected static ?int $sort = -2;

    protected static bool $isLazy = false;

    protected static string $view = 'filament.widgets.taj-info-widget';
}

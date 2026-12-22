<?php

namespace App\Providers\Filament;

use App\Filament\Auth\CustomLogin;
use App\Filament\Auth\CustomProfile;
use Filament\Http\Middleware\Authenticate;
use Filament\Http\Middleware\AuthenticateSession;
use Filament\Http\Middleware\DisableBladeIconComponents;
use Filament\Http\Middleware\DispatchServingFilamentEvent;
use Filament\Navigation\MenuItem;
use Filament\Pages;
use Filament\Panel;
use Filament\PanelProvider;
use Filament\Support\Colors\Color;
use Filament\Support\Enums\MaxWidth;
use Filament\View\PanelsRenderHook;
use Illuminate\Cookie\Middleware\AddQueuedCookiesToResponse;
use Illuminate\Cookie\Middleware\EncryptCookies;
use Illuminate\Foundation\Http\Middleware\VerifyCsrfToken;
use Illuminate\Routing\Middleware\SubstituteBindings;
use Illuminate\Session\Middleware\StartSession;
use Illuminate\Support\HtmlString;
use Illuminate\View\Middleware\ShareErrorsFromSession;

class AdminPanelProvider extends PanelProvider
{
    public function panel(Panel $panel): Panel
    {
        return $panel
            ->default()
            ->id('admin')
            ->brandName('منصة تاج التعليمية')
            ->brandLogo(fn () => view('filament.components.brand-logo'))
            ->brandLogoHeight('2.25rem')
            ->favicon(asset('favicon.ico'))
            ->path('admin')
            ->login(CustomLogin::class)
            ->profile(CustomProfile::class)
            ->userMenuItems([
                'profile' => MenuItem::make()->label('إعدادات الحساب')->icon('heroicon-o-user-circle'),
                'logout' => MenuItem::make()->label('تسجيل الخروج')->icon('heroicon-o-arrow-right-on-rectangle'),
            ])
            ->font('Cairo')
            ->colors([
                'primary' => '#1D4ED8', // Royal Blue
                'success' => '#10B981', // Emerald
                'warning' => '#F59E0B', // Amber/Gold
                'danger' => '#EF4444', // Red
                'info' => '#3B82F6', // Blue
                'gray' => Color::Slate,
            ])
            ->spa()
            ->sidebarCollapsibleOnDesktop()
            ->sidebarWidth('16rem')
            ->maxContentWidth(MaxWidth::Full)
            ->globalSearchKeyBindings(['command+k', 'ctrl+k'])
            ->renderHook(
                PanelsRenderHook::HEAD_END,
                fn (): HtmlString => new HtmlString(
                    '<meta name="robots" content="noindex, nofollow">'
                    .'<link rel="icon" href="'.asset('icon.svg').'" type="image/svg+xml">'
                    .'<link rel="icon" href="'.asset('icon-192.png').'" sizes="192x192" type="image/png">'
                    .'<link rel="apple-touch-icon" href="'.asset('apple-icon.png').'">'
                    .'<link rel="stylesheet" href="'.asset('css/filament-custom.css').'">'
                )
            )
            ->renderHook(
                PanelsRenderHook::AUTH_LOGIN_FORM_AFTER,
                fn () => view('filament.components.auth-footer')
            )
            ->discoverResources(in: app_path('Filament/Resources'), for: 'App\\Filament\\Resources')
            ->discoverPages(in: app_path('Filament/Pages'), for: 'App\\Filament\\Pages')
            ->pages([
                Pages\Dashboard::class,
            ])
            ->discoverWidgets(in: app_path('Filament/Widgets'), for: 'App\\Filament\\Widgets')
            ->widgets([
            ])
            ->middleware([
                EncryptCookies::class,
                AddQueuedCookiesToResponse::class,
                StartSession::class,
                AuthenticateSession::class,
                ShareErrorsFromSession::class,
                VerifyCsrfToken::class,
                SubstituteBindings::class,
                DisableBladeIconComponents::class,
                DispatchServingFilamentEvent::class,
            ])
            ->authMiddleware([
                Authenticate::class,
            ]);
    }
}

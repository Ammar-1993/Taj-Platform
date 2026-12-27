<?php

namespace App\Providers\Filament;

use App\Filament\Auth\CustomLogin;
use App\Filament\Auth\CustomProfile;
use Filament\FontProviders\LocalFontProvider;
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
        $cairoCssPath = public_path('css/cairo.css');
        $cairoCssVersion = is_file($cairoCssPath) ? filemtime($cairoCssPath) : 1;

        return $panel
            ->default()
            ->id('admin')
            ->brandName('منصة تاج التعليمية')
            ->brandLogo(fn () => view('filament.components.brand-logo'))
            ->brandLogoHeight('2.25rem')
            ->favicon('/favicon.ico')
            ->path('admin')
            ->login(CustomLogin::class)
            ->profile(CustomProfile::class)
            ->userMenuItems([
                'profile' => MenuItem::make()->label('إعدادات الحساب')->icon('heroicon-o-user-circle'),
                'logout' => MenuItem::make()->label('تسجيل الخروج')->icon('heroicon-o-arrow-right-on-rectangle'),
            ])
            ->font(
                'Cairo',
                url: '/css/cairo.css?v='.$cairoCssVersion,
                provider: LocalFontProvider::class,
            )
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
                PanelsRenderHook::STYLES_BEFORE,
                fn (): HtmlString => new HtmlString(
                    '<link rel="preload" href="/fonts/cairo/cairo-arabic.woff2" as="font" type="font/woff2" crossorigin>'
                )
            )
            ->renderHook(
                PanelsRenderHook::HEAD_END,
                function (): HtmlString {
                    $customCssPath = public_path('css/filament-custom.css');
                    $customCssVersion = is_file($customCssPath) ? filemtime($customCssPath) : 1;

                    return new HtmlString(
                        '<meta name="robots" content="noindex, nofollow">'
                        .'<meta name="description" content="بوابة الإدارة والحوكمة لمنصة تاج التعليمية">'
                        .'<link rel="icon" href="/icon.svg" type="image/svg+xml">'
                        .'<link rel="icon" href="/icon-192.png" sizes="192x192" type="image/png">'
                        .'<link rel="apple-touch-icon" href="/apple-icon.png">'
                        .'<link rel="stylesheet" href="/css/filament-custom.css?v='.$customCssVersion.'">'
                    );
                }
            )
            ->renderHook(
                PanelsRenderHook::BODY_END,
                fn (): HtmlString => new HtmlString(
                    '<script data-navigate-once>'
                    .'(function(){'
                    .'var sync=function(){'
                    .'document.querySelectorAll(\'.fi-modal[role="dialog"]\').forEach(function(el){'
                    .'if(el.hasAttribute("aria-labelledby")){'
                    .'if(el.hasAttribute("data-taj-fallback-aria")){el.removeAttribute("aria-label");el.removeAttribute("data-taj-fallback-aria");}'
                    .'}else if(!el.hasAttribute("aria-label")){'
                    .'el.setAttribute("aria-label","نافذة إجراءات النظام");'
                    .'el.setAttribute("data-taj-fallback-aria","1");'
                    .'}'
                    .'});'
                    .'};'
                    .'sync();'
                    .'document.addEventListener("DOMContentLoaded",sync);'
                    .'document.addEventListener("livewire:navigated",sync);'
                    .'if(typeof MutationObserver!=="undefined"&&document.body){'
                    .'new MutationObserver(sync).observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:["aria-labelledby"]});'
                    .'}'
                    .'})();'
                    .'</script>'
                )
            )
            ->renderHook(
                PanelsRenderHook::BODY_END,
                function (): HtmlString {
                    $path = public_path('js/taj-a11y.js');
                    $version = is_file($path) ? filemtime($path) : 1;

                    return new HtmlString(
                        '<script src="/js/taj-a11y.js?v='.$version.'" defer data-navigate-once></script>'
                    );
                }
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

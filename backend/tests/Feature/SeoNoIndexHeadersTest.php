<?php

namespace Tests\Feature;

use Tests\TestCase;

class SeoNoIndexHeadersTest extends TestCase
{
    public function test_backend_gateway_welcome_page_includes_noindex_and_canonical_brand_icons(): void
    {
        $response = $this->get('/');

        $response->assertOk();
        $response->assertSee('<meta name="robots" content="noindex, nofollow">', false);
        $response->assertSee('<meta name="description" content="منصة تاج التعليمية — البوابة السحابية الموحدة لمنظومة التعليم التفاعلي المباشر">', false);
        $response->assertSee('<link rel="preconnect" href="https://fonts.bunny.net" crossorigin>', false);
        $response->assertSee('family=cairo:600,700,800,900&display=swap', false);
        $response->assertDontSee('/build/assets/', false);
        $response->assertSee('href="/favicon.ico"', false);
        $response->assertSee('href="/icon.svg"', false);
        $response->assertSee('href="/icon-192.png"', false);
    }

    public function test_filament_admin_login_page_includes_noindex_and_canonical_brand_icons(): void
    {
        $response = $this->get('/admin/login');

        $response->assertOk();
        $response->assertSee('<meta name="robots" content="noindex, nofollow">', false);
        $response->assertSee('<meta name="description" content="بوابة الإدارة والحوكمة لمنصة تاج التعليمية">', false);
        $response->assertDontSee('fonts.bunny.net', false);
        $response->assertSee('<link rel="preload" href="/fonts/cairo/cairo-arabic.woff2" as="font" type="font/woff2" crossorigin>', false);
        $response->assertSee('href="/css/cairo.css?v=', false);
        $response->assertSee('href="/favicon.ico"', false);
        $response->assertSee('href="/icon.svg"', false);
        $response->assertSee('href="/icon-192.png"', false);
        $response->assertSee('href="/apple-icon.png"', false);
        $response->assertSee('href="/css/filament-custom.css?v=', false);
        $response->assertDontSee('http://api.taj-edu.online/favicon.ico', false);
        $response->assertDontSee('tabindex="1"', false);
        $response->assertDontSee('tabindex="2"', false);
        $response->assertSee('data-taj-fallback-aria', false);
        $response->assertSee('js/taj-a11y.js', false);
    }

    public function test_production_nginx_csp_enforces_upgrade_insecure_requests_and_noindex(): void
    {
        $headersConfig = file_get_contents(base_path('docker/8.3/nginx-security-headers.conf'));

        $this->assertNotFalse($headersConfig);
        $this->assertStringContainsString('add_header X-Robots-Tag "noindex, nofollow" always;', $headersConfig);
        $this->assertStringContainsString('add_header Cross-Origin-Opener-Policy "same-origin" always;', $headersConfig);
        $this->assertStringContainsString('upgrade-insecure-requests;', $headersConfig);

        $nginxProdConfig = file_get_contents(base_path('docker/8.3/nginx-prod.conf'));

        $this->assertNotFalse($nginxProdConfig);
        $this->assertMatchesRegularExpression(
            '/location\s+~\s+\^\/livewire\/\.\*\\\\\.map\$\s*\{[^}]*return\s+404;/s',
            $nginxProdConfig
        );
    }
}

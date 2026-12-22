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
        $response->assertSee('href="/favicon.ico"', false);
        $response->assertSee('href="/icon.svg"', false);
        $response->assertSee('href="/icon-192.png"', false);
    }

    public function test_filament_admin_login_page_includes_noindex_and_canonical_brand_icons(): void
    {
        $response = $this->get('/admin/login');

        $response->assertOk();
        $response->assertSee('<meta name="robots" content="noindex, nofollow">', false);
        $response->assertSee('icon-192.png', false);
    }
}

<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Str;
use Laravel\Sanctum\Sanctum;
use PHPUnit\Framework\Attributes\Test;
use RecursiveDirectoryIterator;
use RecursiveIteratorIterator;
use Tests\TestCase;

class Phase1RoutingHardeningTest extends TestCase
{
    use RefreshDatabase;

    #[Test]
    public function notifications_endpoints_list_unread_and_mark_as_read(): void
    {
        $user = User::factory()->create();
        $notification = $user->notifications()->create([
            'id' => (string) Str::uuid(),
            'type' => 'App\\Notifications\\SystemTestNotification',
            'data' => ['message' => 'إشعار تجريبي'],
        ]);

        Sanctum::actingAs($user);

        $listResponse = $this->getJson('/api/v1/notifications');
        $listResponse->assertStatus(200)
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $notification->id);

        $readResponse = $this->postJson("/api/v1/notifications/{$notification->id}/read");
        $readResponse->assertStatus(200)
            ->assertJson(['status' => 'success']);

        $this->assertNotNull($notification->fresh()->read_at);

        $afterReadResponse = $this->getJson('/api/v1/notifications');
        $afterReadResponse->assertStatus(200)
            ->assertJsonCount(0, 'data');
    }

    #[Test]
    public function root_route_returns_200_without_closure(): void
    {
        $this->get('/')->assertStatus(200);
    }

    #[Test]
    public function unused_public_subjects_closure_route_is_removed(): void
    {
        $this->getJson('/api/v1/public/subjects')->assertStatus(404);
    }

    #[Test]
    public function login_redirect_uses_configured_frontend_url(): void
    {
        config(['app.frontend_url' => 'https://staging.taj-edu.online/']);

        $response = $this->get(route('login'));

        $response->assertRedirect('https://staging.taj-edu.online/login');
    }

    #[Test]
    public function payout_store_endpoint_is_rate_limited(): void
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);

        for ($i = 0; $i < 5; $i++) {
            $this->postJson('/api/v1/wallet/payouts', [])->assertStatus(422);
        }

        $this->postJson('/api/v1/wallet/payouts', [])->assertStatus(429);
    }

    #[Test]
    public function payments_create_endpoint_is_rate_limited(): void
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);

        for ($i = 0; $i < 10; $i++) {
            $this->postJson('/api/v1/payments/create', [])->assertStatus(422);
        }

        $this->postJson('/api/v1/payments/create', [])->assertStatus(429);
    }

    #[Test]
    public function zero_env_calls_exist_outside_config_directory(): void
    {
        $directories = [
            base_path('app'),
            base_path('routes'),
            base_path('bootstrap'),
        ];

        $violations = [];

        foreach ($directories as $directory) {
            $iterator = new RecursiveIteratorIterator(new RecursiveDirectoryIterator($directory));

            foreach ($iterator as $file) {
                if (! $file->isFile() || $file->getExtension() !== 'php') {
                    continue;
                }

                $path = $file->getPathname();
                if (str_starts_with($path, base_path('bootstrap/cache'))) {
                    continue;
                }

                $tokens = token_get_all((string) file_get_contents($path));
                $count = count($tokens);

                for ($i = 0; $i < $count; $i++) {
                    if (! is_array($tokens[$i]) || $tokens[$i][0] !== T_STRING || strtolower($tokens[$i][1]) !== 'env') {
                        continue;
                    }

                    $prev = $i - 1;
                    while ($prev >= 0 && is_array($tokens[$prev]) && in_array($tokens[$prev][0], [T_WHITESPACE, T_COMMENT, T_DOC_COMMENT], true)) {
                        $prev--;
                    }

                    if ($prev >= 0 && is_array($tokens[$prev]) && in_array($tokens[$prev][0], [T_OBJECT_OPERATOR, T_NULLSAFE_OBJECT_OPERATOR, T_DOUBLE_COLON, T_FUNCTION], true)) {
                        continue;
                    }

                    $next = $i + 1;
                    while ($next < $count && is_array($tokens[$next]) && in_array($tokens[$next][0], [T_WHITESPACE, T_COMMENT, T_DOC_COMMENT], true)) {
                        $next++;
                    }

                    if ($next < $count && $tokens[$next] === '(') {
                        $violations[] = str_replace(base_path().'/', '', $path).':'.$tokens[$i][2];
                    }
                }
            }
        }

        $this->assertSame([], $violations, 'Found forbidden env() calls outside config/: '.implode(', ', $violations));
    }

    #[Test]
    public function trusted_proxies_are_configured_via_app_config(): void
    {
        $this->assertSame('*', config('app.trusted_proxies'));

        $response = $this->withServerVariables([
            'REMOTE_ADDR' => '10.0.0.5',
            'HTTP_X_FORWARDED_PROTO' => 'https',
        ])->get('/');

        $response->assertStatus(200);
    }
}

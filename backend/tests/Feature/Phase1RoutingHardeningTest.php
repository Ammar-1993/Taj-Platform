<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Str;
use Laravel\Sanctum\Sanctum;
use PHPUnit\Framework\Attributes\Test;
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
}

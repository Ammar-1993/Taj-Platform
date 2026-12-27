<?php

namespace Tests\Feature\Admin;

use App\Filament\Widgets\DashboardStats;
use App\Filament\Widgets\FinancialOverview;
use App\Filament\Widgets\LatestBookings;
use App\Filament\Widgets\RevenueChart;
use App\Filament\Widgets\TajAccountWidget;
use App\Filament\Widgets\TajInfoWidget;
use App\Models\User;
use App\Models\Wallet;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Cache;
use Livewire\Livewire;
use PHPUnit\Framework\Attributes\Test;
use Spatie\Permission\Models\Role;
use Tests\TestCase;

class DashboardWidgetsStabilityTest extends TestCase
{
    use RefreshDatabase;

    protected User $admin;

    protected function setUp(): void
    {
        parent::setUp();

        Role::firstOrCreate(['name' => 'admin']);
        Role::firstOrCreate(['name' => 'teacher']);
        Role::firstOrCreate(['name' => 'student']);

        $this->admin = User::factory()->create([
            'name' => 'مشرف اللوحة',
            'is_active' => true,
        ]);
        $this->admin->assignRole('admin');
    }

    #[Test]
    public function it_enforces_deterministic_widget_sort_order_and_cls_safe_lazy_flags(): void
    {
        $this->assertSame(-3, TajAccountWidget::getSort());
        $this->assertSame(-2, TajInfoWidget::getSort());
        $this->assertSame(1, DashboardStats::getSort());
        $this->assertSame(2, RevenueChart::getSort());
        $this->assertSame(3, FinancialOverview::getSort());
        $this->assertSame(4, LatestBookings::getSort());

        // Above-the-fold static & cached widgets render eagerly to eliminate initial CLS
        $this->assertFalse(TajAccountWidget::isLazy());
        $this->assertFalse(TajInfoWidget::isLazy());
        $this->assertFalse(DashboardStats::isLazy());

        // Below-the-fold chart, secondary financial stats, and table remain lazy
        $this->assertTrue(RevenueChart::isLazy());
        $this->assertTrue(FinancialOverview::isLazy());
        $this->assertTrue(LatestBookings::isLazy());
    }

    #[Test]
    public function dashboard_renders_eager_top_widgets_and_reserved_placeholder_heights_for_lazy_widgets(): void
    {
        $response = $this->actingAs($this->admin)->get('/admin');

        $response->assertOk();
        // Eager top widgets render directly in initial HTML without 8rem skeleton shift
        $response->assertSee('fi-account-widget', false);
        $response->assertSee('fi-info-widget', false);
        $response->assertSee('fi-wi-stats-overview', false);
        $response->assertDontSee('style="height: 8rem;"', false);

        // Lazy widgets reserve explicit placeholder heights matching hydrated dimensions
        $response->assertSee('style="height: 25.6875rem;"', false);
        $response->assertSee('style="height: 8.875rem;"', false);
        $response->assertSee('style="height: 24rem;"', false);
    }

    #[Test]
    public function financial_overview_caches_aggregates_for_five_minutes_consistent_with_dashboard_stats(): void
    {
        Wallet::create([
            'user_id' => $this->admin->id,
            'balance' => 350.50,
        ]);

        $this->assertFalse(Cache::has('filament_financial_overview'));

        Livewire::actingAs($this->admin)
            ->test(FinancialOverview::class)
            ->assertSee('350.50 SAR');

        $cached = Cache::get('filament_financial_overview');
        $this->assertIsArray($cached);
        $this->assertEquals(350.50, $cached['total_wallets_balance']);
    }
}

<?php

namespace Tests\Feature\Admin;

use App\Enums\PayoutStatus;
use App\Filament\Resources\BookingResource;
use App\Filament\Resources\GradeLevelResource;
use App\Filament\Resources\PayoutRequestResource;
use App\Filament\Resources\PayoutRequestResource\Pages\ListPayoutRequests;
use App\Filament\Resources\SubjectResource;
use App\Filament\Resources\SupportTicketResource;
use App\Filament\Resources\TeacherProfileResource;
use App\Filament\Resources\UserResource;
use App\Filament\Resources\WalletResource;
use App\Models\PayoutRequest;
use App\Models\User;
use Filament\Resources\Pages\ListRecords;
use Filament\Tables\Table;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Livewire\Livewire;
use PHPUnit\Framework\Attributes\Test;
use Spatie\Permission\Models\Role;
use Tests\TestCase;

class AdminMobileTableResponsivenessTest extends TestCase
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
            'is_active' => true,
        ]);
        $this->admin->assignRole('admin');
    }

    #[Test]
    public function secondary_table_columns_hide_below_mobile_breakpoints_while_remaining_visible_on_desktop(): void
    {
        $matrix = [
            TeacherProfileResource::class => [
                'subject.name' => 'md',
                'updated_at' => 'md',
            ],
            SupportTicketResource::class => [
                'booking_id' => 'md',
            ],
            BookingResource::class => [
                'net_paid' => 'md',
            ],
            PayoutRequestResource::class => [
                'bank_name' => 'md',
                'created_at' => 'md',
            ],
            WalletResource::class => [
                'updated_at' => 'md',
            ],
            GradeLevelResource::class => [
                'student_profiles_count' => 'md',
                'updated_at' => 'md',
            ],
            SubjectResource::class => [
                'teacher_profiles_count' => 'md',
            ],
            UserResource::class => [
                'email' => 'md',
                'phone' => 'lg',
            ],
        ];

        foreach ($matrix as $resourceClass => $columns) {
            $dummyPage = new class extends ListRecords
            {
                public static string $targetResource = '';

                public static function getResource(): string
                {
                    return self::$targetResource;
                }
            };
            $dummyPage::$targetResource = $resourceClass;

            /** @var Table $table */
            $table = $resourceClass::table(Table::make($dummyPage));

            foreach ($columns as $columnName => $expectedBreakpoint) {
                $column = $table->getColumn($columnName);
                $this->assertNotNull($column, "Column {$columnName} missing on {$resourceClass}");
                $this->assertSame(
                    $expectedBreakpoint,
                    $column->getVisibleFrom(),
                    "Expected {$columnName} on {$resourceClass} to have visibleFrom('{$expectedBreakpoint}')"
                );
                $this->assertFalse(
                    $column->isToggledHiddenByDefault(),
                    "Column {$columnName} on {$resourceClass} must remain visible by default on Desktop"
                );
            }
        }
    }

    #[Test]
    public function payout_request_view_modal_exposes_bank_name_iban_and_rejection_notes_for_mobile_admins(): void
    {
        $teacher = User::factory()->create(['name' => 'أستاذ السحب البنكي']);
        $teacher->assignRole('teacher');

        $payout = PayoutRequest::create([
            'user_id' => $teacher->id,
            'amount' => 425.75,
            'bank_name' => 'مصرف الراجحي',
            'iban' => 'SA4420000001234567891234',
            'status' => PayoutStatus::REJECTED->value,
            'admin_notes' => 'رقم الآيبان غير مطابق لاسم صاحب الحساب',
        ]);

        Livewire::actingAs($this->admin)
            ->test(ListPayoutRequests::class)
            ->assertTableActionExists('view')
            ->mountTableAction('view', $payout)
            ->assertSee('مصرف الراجحي')
            ->assertSee('SA4420000001234567891234')
            ->assertSee('425.75 SAR')
            ->assertSee('رقم الآيبان غير مطابق لاسم صاحب الحساب');
    }
}

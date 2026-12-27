<?php

namespace Tests\Feature\Admin;

use App\Filament\Auth\CustomProfile;
use App\Filament\Resources\BookingResource\Pages\ListBookings;
use App\Filament\Resources\SubjectResource;
use App\Models\Booking;
use App\Models\GradeLevel;
use App\Models\Subject;
use App\Models\TeacherProfile;
use App\Models\TeacherSlot;
use App\Models\User;
use Filament\Forms\ComponentContainer;
use Filament\Forms\Components\FileUpload;
use Filament\Resources\Pages\ListRecords;
use Filament\Tables\Columns\ImageColumn;
use Filament\Tables\Contracts\HasTable;
use Filament\Tables\Table;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\Storage;
use Livewire\Livewire;
use PHPUnit\Framework\Attributes\Test;
use Spatie\Permission\Models\Role;
use Tests\TestCase;

class AdminBackendPerformanceHardeningTest extends TestCase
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
    public function admin_performance_indexes_exist_and_migration_is_cleanly_reversible(): void
    {
        $expectedIndexes = [
            ['bookings', 'idx_bookings_created_at'],
            ['bookings', 'idx_bookings_booking_date'],
            ['support_tickets', 'idx_support_tickets_created_at'],
            ['support_tickets', 'idx_support_tickets_status_created_at'],
            ['payout_requests', 'idx_payout_requests_status_created_at'],
            ['payout_requests', 'idx_payout_requests_created_at'],
            ['users', 'idx_users_created_at'],
            ['wallets', 'idx_wallets_balance'],
        ];

        foreach ($expectedIndexes as [$table, $index]) {
            $this->assertTrue(Schema::hasIndex($table, $index), "Missing index {$index} on {$table}");
        }

        $migration = require database_path('migrations/2026_12_27_080000_add_admin_portal_performance_indexes.php');
        $migration->down();

        foreach ($expectedIndexes as [$table, $index]) {
            $this->assertFalse(Schema::hasIndex($table, $index), "Index {$index} on {$table} was not dropped in down()");
        }

        $migration->up();

        foreach ($expectedIndexes as [$table, $index]) {
            $this->assertTrue(Schema::hasIndex($table, $index), "Index {$index} on {$table} was not recreated in up()");
        }
    }

    #[Test]
    public function kyc_verification_view_caches_document_sizes_and_does_not_poison_cache_on_missing_file(): void
    {
        $diskName = config('filesystems.kyc_disk', 'kyc');
        Storage::fake($diskName);
        Storage::disk($diskName)->put(
            'teacher_documents/degree_cached.pdf',
            str_repeat('A', 120 * 1024)
        );

        $teacher = User::factory()->create();
        $teacher->assignRole('teacher');
        $grade = GradeLevel::create(['name' => 'Secondary', 'session_price' => 120]);
        $subject = Subject::create(['grade_level_id' => $grade->id, 'name' => 'Physics', 'is_active' => true]);

        $profile = TeacherProfile::create([
            'user_id' => $teacher->id,
            'subject_id' => $subject->id,
            'bio' => 'Physics teacher',
            'national_id_path' => 'teacher_documents/missing_id.jpg',
            'degree_path' => 'teacher_documents/degree_cached.pdf',
            'is_verified' => false,
        ]);

        $html = view('filament.components.teacher-verification-documents', [
            'getRecord' => static fn () => $profile,
            'record' => $profile,
        ])->render();

        $this->assertStringContainsString('120 KB', $html);
        $this->assertIsInt(Cache::get('kyc_size:teacher_documents/degree_cached.pdf'));
        $this->assertNull(Cache::get('kyc_size:teacher_documents/missing_id.jpg'));
    }

    #[Test]
    public function profile_avatar_and_subject_icon_skip_synchronous_remote_file_metadata_checks(): void
    {
        $this->admin->update(['avatar_url' => 'avatars/remote_r2_avatar.png']);

        // Even when the object does not exist on the local fake disk, profile page loads without failing or blocking on HEAD
        Storage::fake(config('filesystems.default', 'public'));

        $this->actingAs($this->admin)
            ->get('/admin/profile')
            ->assertOk();

        $profileComponent = Livewire::actingAs($this->admin)->test(CustomProfile::class)->instance();
        /** @var ComponentContainer $form */
        $form = $profileComponent->form;
        /** @var FileUpload|null $avatarField */
        $avatarField = $form->getComponent('data.avatar_url');

        $this->assertNotNull($avatarField);
        $this->assertFalse($avatarField->shouldFetchFileInformation());

        $dummyLivewire = new class extends ListRecords implements HasTable
        {
            protected static string $resource = SubjectResource::class;
        };
        $table = SubjectResource::table(Table::make($dummyLivewire));
        /** @var ImageColumn|null $iconColumn */
        $iconColumn = $table->getColumn('icon_path');

        $this->assertNotNull($iconColumn);
        $this->assertFalse($iconColumn->shouldCheckFileExistence());
    }

    #[Test]
    public function booking_date_filter_uses_sargable_half_open_range_preserving_final_day_records(): void
    {
        $student = User::factory()->create(['name' => 'طالب اختبار النطاق']);
        $student->assignRole('student');
        $teacher = User::factory()->create(['name' => 'معلم اختبار النطاق']);
        $teacher->assignRole('teacher');

        $dates = [
            '2026-06-30' => 'طالب قبل النطاق',
            '2026-07-01' => 'طالب بداية النطاق',
            '2026-07-31' => 'طالب نهاية النطاق',
            '2026-08-01' => 'طالب بعد النطاق',
        ];

        $bookingsByDate = [];
        foreach ($dates as $date => $studentName) {
            $s = User::factory()->create(['name' => $studentName]);
            $s->assignRole('student');
            $slot = TeacherSlot::create([
                'teacher_id' => $teacher->id,
                'slot_date' => $date,
                'start_time' => '16:00:00',
                'end_time' => '17:00:00',
                'status' => 'booked',
            ]);
            $bookingsByDate[$date] = Booking::create([
                'student_id' => $s->id,
                'booked_by_id' => $s->id,
                'teacher_id' => $teacher->id,
                'teacher_slot_id' => $slot->id,
                'booking_date' => $date,
                'session_price' => 100,
                'discount_amount' => 0,
                'net_paid' => 100,
                'agora_channel' => 'chan_'.$date,
                'status' => 'completed',
            ]);
        }

        Livewire::actingAs($this->admin)
            ->test(ListBookings::class)
            ->filterTable('booking_date', [
                'booked_from' => '2026-07-01',
                'booked_until' => '2026-07-31',
            ])
            ->assertCanSeeTableRecords([
                $bookingsByDate['2026-07-01'],
                $bookingsByDate['2026-07-31'],
            ])
            ->assertCanNotSeeTableRecords([
                $bookingsByDate['2026-06-30'],
                $bookingsByDate['2026-08-01'],
            ]);
    }

    #[Test]
    public function production_php_ini_enforces_opcache_capacity_realpath_cache_and_disables_jit(): void
    {
        $ini = parse_ini_file(base_path('php.ini'), true, INI_SCANNER_RAW);

        $this->assertIsArray($ini);
        $this->assertSame('4096K', $ini['realpath_cache_size'] ?? null);
        $this->assertSame('600', $ini['realpath_cache_ttl'] ?? null);
        $this->assertSame('20000', $ini['opcache']['opcache.max_accelerated_files'] ?? null);
        $this->assertSame('off', $ini['opcache']['opcache.jit'] ?? null);
        $this->assertSame('0', $ini['opcache']['opcache.jit_buffer_size'] ?? null);
    }
}

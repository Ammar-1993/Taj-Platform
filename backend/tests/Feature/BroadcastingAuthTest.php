<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use PHPUnit\Framework\Attributes\Test;
use Spatie\Permission\Models\Role;
use Tests\TestCase;

class BroadcastingAuthTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        Role::firstOrCreate(['name' => 'teacher', 'guard_name' => 'web']);
        Role::firstOrCreate(['name' => 'student', 'guard_name' => 'web']);

        config([
            'broadcasting.default' => 'reverb',
            'broadcasting.connections.reverb.key' => 'test-reverb-key',
            'broadcasting.connections.reverb.secret' => 'test-reverb-secret',
            'broadcasting.connections.reverb.app_id' => '100001',
        ]);

        require base_path('routes/channels.php');
    }

    #[Test]
    public function unauthenticated_request_to_api_broadcasting_auth_is_rejected_with_401(): void
    {
        $response = $this->postJson('/api/broadcasting/auth', [
            'socket_id' => '1234.5678',
            'channel_name' => 'private-App.Models.User.1',
        ]);

        $response->assertStatus(401);
    }

    #[Test]
    public function authenticated_user_can_authorize_own_private_channel_via_bearer_token(): void
    {
        $student = User::factory()->create(['is_active' => true]);
        $student->assignRole('student');
        $token = $student->createToken('spa-token')->plainTextToken;

        $response = $this->withHeader('Authorization', "Bearer {$token}")
            ->postJson('/api/broadcasting/auth', [
                'socket_id' => '1234.5678',
                'channel_name' => "private-App.Models.User.{$student->id}",
            ]);

        $response->assertStatus(200)
            ->assertJsonStructure(['auth']);
    }

    #[Test]
    public function authenticated_user_cannot_authorize_another_users_private_channel(): void
    {
        $student = User::factory()->create(['is_active' => true]);
        $otherUser = User::factory()->create(['is_active' => true]);
        $token = $student->createToken('spa-token')->plainTextToken;

        $response = $this->withHeader('Authorization', "Bearer {$token}")
            ->postJson('/api/broadcasting/auth', [
                'socket_id' => '1234.5678',
                'channel_name' => "private-App.Models.User.{$otherUser->id}",
            ]);

        $response->assertStatus(403);
    }

    #[Test]
    public function teacher_channel_authorizes_own_teacher_and_rejects_student_or_inactive_user(): void
    {
        $teacher = User::factory()->create(['is_active' => true]);
        $teacher->assignRole('teacher');
        $teacherToken = $teacher->createToken('teacher-token')->plainTextToken;

        $this->withHeader('Authorization', "Bearer {$teacherToken}")
            ->postJson('/api/broadcasting/auth', [
                'socket_id' => '1234.5678',
                'channel_name' => "private-teacher.{$teacher->id}",
            ])
            ->assertStatus(200)
            ->assertJsonStructure(['auth']);

        $student = User::factory()->create(['is_active' => true]);
        $student->assignRole('student');
        $studentToken = $student->createToken('student-token')->plainTextToken;

        $this->withHeader('Authorization', "Bearer {$studentToken}")
            ->postJson('/api/broadcasting/auth', [
                'socket_id' => '1234.5678',
                'channel_name' => "private-teacher.{$student->id}",
            ])
            ->assertStatus(403);

        $inactiveTeacher = User::factory()->create(['is_active' => false]);
        $inactiveTeacher->assignRole('teacher');
        $inactiveToken = $inactiveTeacher->createToken('inactive-token')->plainTextToken;

        $this->withHeader('Authorization', "Bearer {$inactiveToken}")
            ->postJson('/api/broadcasting/auth', [
                'socket_id' => '1234.5678',
                'channel_name' => "private-teacher.{$inactiveTeacher->id}",
            ])
            ->assertStatus(403);
    }
}

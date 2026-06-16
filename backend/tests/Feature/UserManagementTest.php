<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class UserManagementTest extends TestCase
{
    use DatabaseTransactions;

    private function adminHeaders(): array
    {
        $login = $this->postJson('/api/login', [
            'username' => 'admin',
            'password' => 'password',
            'device_name' => 'web',
        ])->assertOk();

        return ['Authorization' => 'Bearer ' . $login->json('token')];
    }

    public function test_admin_can_list_active_users(): void
    {
        $response = $this->withHeaders($this->adminHeaders())
            ->getJson('/api/users');

        $response->assertOk()
            ->assertJsonFragment(['username' => 'admin', 'role' => 'admin'])
            ->assertJsonFragment(['username' => 'staff', 'role' => 'staff']);
    }

    public function test_admin_can_create_user_and_validation_rejects_bad_input(): void
    {
        $headers = $this->adminHeaders();

        $this->withHeaders($headers)
            ->postJson('/api/user/add', [
                'fname' => 'Bad',
                'lname' => 'Input',
                'username' => 'bad_input_user',
                'password' => 'short',
                'password_confirmation' => 'mismatch',
                'role' => 'invalid_role',
            ])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['password', 'role']);

        $response = $this->withHeaders($headers)
            ->postJson('/api/user/add', [
                'fname' => 'Liza',
                'lname' => 'Bautista',
                'username' => 'liza_staff',
                'password' => 'password123',
                'password_confirmation' => 'password123',
                'role' => 'staff',
            ]);

        $response->assertStatus(201)
            ->assertJsonPath('status', 'success')
            ->assertJsonPath('user.username', 'liza_staff')
            ->assertJsonPath('user.role', 'staff');

        $this->assertDatabaseHas('users', [
            'username' => 'liza_staff',
            'role' => 'staff',
            'isActive' => 1,
        ]);
    }

    public function test_admin_can_update_user(): void
    {
        $headers = $this->adminHeaders();

        $user = User::create([
            'fname' => 'Mark',
            'lname' => 'Villanueva',
            'username' => 'mark_v',
            'password' => Hash::make('oldpassword'),
            'role' => 'staff',
            'isActive' => true,
        ]);

        $response = $this->withHeaders($headers)
            ->putJson("/api/user/update/{$user->id}", [
                'fname' => 'Mark Anthony',
                'lname' => 'Villanueva',
                'username' => 'mark_admin',
                'role' => 'admin',
                'password' => 'newpassword123',
                'password_confirmation' => 'newpassword123',
            ]);

        $response->assertOk()
            ->assertJsonPath('status', 'success')
            ->assertJsonPath('user.fname', 'Mark Anthony')
            ->assertJsonPath('user.username', 'mark_admin')
            ->assertJsonPath('user.role', 'admin');

        $user->refresh();
        $this->assertTrue(Hash::check('newpassword123', $user->password));
    }

    public function test_admin_can_disable_and_reenable_user(): void
    {
        $headers = $this->adminHeaders();

        $user = User::create([
            'fname' => 'Ramon',
            'lname' => 'Cruz',
            'username' => 'ramon_cruz',
            'password' => Hash::make('password123'),
            'role' => 'staff',
            'isActive' => true,
        ]);

        $this->withHeaders($headers)
            ->putJson("/api/user/{$user->id}/disable")
            ->assertOk()
            ->assertJsonPath('status', 'success');

        $this->assertDatabaseHas('users', [
            'id' => $user->id,
            'isActive' => 0,
        ]);

        // Re-enable via existing UserManagementController reactivation path
        $this->withHeaders($headers)
            ->postJson('/api/user/add', [
                'fname' => 'Ramon',
                'lname' => 'Cruz',
                'username' => 'ramon_cruz',
                'password' => 'password456',
                'password_confirmation' => 'password456',
                'role' => 'staff',
            ])
            ->assertOk()
            ->assertJsonPath('status', 'success');

        $this->assertDatabaseHas('users', [
            'id' => $user->id,
            'isActive' => 1,
        ]);

        $this->postJson('/api/login', [
            'username' => 'ramon_cruz',
            'password' => 'password456',
            'device_name' => 'web',
        ])->assertOk();
    }

    public function test_disabling_user_immediately_revokes_active_sanctum_tokens(): void
    {
        $target = User::create([
            'fname' => 'Active',
            'lname' => 'Staffer',
            'username' => 'active_staffer',
            'password' => Hash::make('password123'),
            'role' => 'staff',
            'isActive' => true,
        ]);

        $targetLogin = $this->postJson('/api/login', [
            'username' => 'active_staffer',
            'password' => 'password123',
            'device_name' => 'web',
        ])->assertOk();

        $targetToken = $targetLogin->json('token');
        $this->assertSame(1, $target->tokens()->count());

        // Confirm target token works before disabling
        $this->withHeader('Authorization', 'Bearer ' . $targetToken)
            ->getJson('/api/user')
            ->assertOk()
            ->assertJsonPath('user.username', 'active_staffer');

        // Clear cached guard and headers so admin request uses admin token cleanly
        $this->flushHeaders();
        $this->app->make('auth')->forgetGuards();

        $adminHeaders = $this->adminHeaders();

        $this->withHeaders($adminHeaders)
            ->putJson("/api/user/{$target->id}/disable")
            ->assertOk();

        $this->assertSame(0, $target->tokens()->count());

        $this->flushHeaders();
        $this->app->make('auth')->forgetGuards();

        // Revoked token must now return 401
        $this->withHeader('Authorization', 'Bearer ' . $targetToken)
            ->getJson('/api/user')
            ->assertStatus(401);
    }
}

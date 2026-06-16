<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class AuthTest extends TestCase
{
    use DatabaseTransactions;

    public function test_admin_can_login_and_receive_sanctum_token_with_admin_role(): void
    {
        $response = $this->postJson('/api/login', [
            'username' => 'admin',
            'password' => 'password',
            'device_name' => 'web',
        ]);

        $response->assertOk()
            ->assertJsonStructure([
                'token',
                'user' => ['id', 'fname', 'lname', 'username', 'role'],
            ])
            ->assertJsonPath('user.username', 'admin')
            ->assertJsonPath('user.role', 'admin');

        $token = $response->json('token');

        $this->withHeader('Authorization', 'Bearer ' . $token)
            ->getJson('/api/user')
            ->assertOk()
            ->assertJsonPath('user.username', 'admin')
            ->assertJsonPath('user.role', 'admin');
    }

    public function test_staff_can_login_and_receive_sanctum_token_with_staff_role(): void
    {
        $response = $this->postJson('/api/login', [
            'username' => 'staff',
            'password' => 'password',
            'device_name' => 'web',
        ]);

        $response->assertOk()
            ->assertJsonStructure(['token', 'user' => ['id', 'fname', 'lname', 'username', 'role']])
            ->assertJsonPath('user.username', 'staff')
            ->assertJsonPath('user.role', 'staff');
    }

    public function test_login_rejects_invalid_password(): void
    {
        $response = $this->postJson('/api/login', [
            'username' => 'admin',
            'password' => 'wrong-password',
            'device_name' => 'web',
        ]);

        $response->assertStatus(422)
            ->assertJsonValidationErrors(['username']);
    }

    public function test_login_rejects_disabled_user(): void
    {
        User::create([
            'fname' => 'Disabled',
            'lname' => 'Tester',
            'username' => 'disabled_tester',
            'password' => Hash::make('password123'),
            'role' => 'staff',
            'isActive' => false,
        ]);

        $response = $this->postJson('/api/login', [
            'username' => 'disabled_tester',
            'password' => 'password123',
            'device_name' => 'web',
        ]);

        $response->assertStatus(422)
            ->assertJsonValidationErrors(['username'])
            ->assertJsonPath('errors.username.0', 'This account has been disabled.');
    }

    public function test_logout_revokes_sanctum_token(): void
    {
        $admin = User::where('username', 'admin')->firstOrFail();
        $tokensBefore = $admin->tokens()->count();

        $login = $this->postJson('/api/login', [
            'username' => 'admin',
            'password' => 'password',
            'device_name' => 'web',
        ])->assertOk();

        $token = $login->json('token');
        $tokenId = (int) explode('|', $token)[0];

        $this->assertSame($tokensBefore + 1, $admin->tokens()->count());
        $this->assertDatabaseHas('personal_access_tokens', ['id' => $tokenId]);

        $this->withHeader('Authorization', 'Bearer ' . $token)
            ->postJson('/api/logout')
            ->assertOk()
            ->assertJson(['message' => 'Logged out successfully']);

        $this->assertSame($tokensBefore, $admin->tokens()->count());
        $this->assertDatabaseMissing('personal_access_tokens', ['id' => $tokenId]);

        $this->flushHeaders();
        $this->app->make('auth')->forgetGuards();

        $this->withHeader('Authorization', 'Bearer ' . $token)
            ->getJson('/api/user')
            ->assertStatus(401);
    }

    public function test_unauthenticated_requests_return_401_json(): void
    {
        $this->getJson('/api/user')
            ->assertStatus(401)
            ->assertJson(['message' => 'Unauthenticated.']);

        $this->get('/api/products')
            ->assertStatus(401);
    }

    public function test_staff_cannot_access_admin_only_routes(): void
    {
        $login = $this->postJson('/api/login', [
            'username' => 'staff',
            'password' => 'password',
            'device_name' => 'web',
        ])->assertOk();

        $headers = ['Authorization' => 'Bearer ' . $login->json('token')];

        // Admin-only routes must be forbidden (403)
        $this->withHeaders($headers)->getJson('/api/users')->assertStatus(403);
        $this->withHeaders($headers)->getJson('/api/expenses')->assertStatus(403);
        $this->withHeaders($headers)->postJson('/api/expense', [
            'description' => 'Unauthorized expense',
            'amount' => 100,
        ])->assertStatus(403);
        $this->withHeaders($headers)->getJson('/api/profit')->assertStatus(403);
        $this->withHeaders($headers)->getJson('/api/dashboard-summary')->assertStatus(403);
        $this->withHeaders($headers)->getJson('/api/dashboard-graph')->assertStatus(403);
        $this->withHeaders($headers)->getJson('/api/alert/low_stock_products')->assertStatus(403);

        // Staff-accessible POS routes must succeed (200)
        $this->withHeaders($headers)->getJson('/api/products')->assertOk();
        $this->withHeaders($headers)->getJson('/api/categories')->assertOk();
        $this->withHeaders($headers)->getJson('/api/sales')->assertOk();
    }
}

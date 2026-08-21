<?php

namespace Tests\Feature;

use App\Models\SystemSetting;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class SystemSettingTest extends TestCase
{
    use DatabaseTransactions;

    private function loginHeaders(string $username = 'admin', string $password = 'password'): array
    {
        $login = $this->postJson('/api/login', [
            'username' => $username,
            'password' => $password,
            'device_name' => 'web',
        ])->assertOk();

        return ['Authorization' => 'Bearer ' . $login->json('token')];
    }

    public function test_public_get_settings_returns_200_with_branding_payload(): void
    {
        $setting = SystemSetting::first();
        $response = $this->getJson('/api/settings');

        $response->assertOk()
            ->assertExactJson([
                'system_name' => $setting?->system_name ?? 'Aqua Springs',
                'logo_url' => $setting?->logo_url,
            ]);
    }

    public function test_unauthenticated_post_settings_returns_401(): void
    {
        $this->postJson('/api/settings', [
            'system_name' => 'Unauthorized Rename',
        ])
            ->assertStatus(401)
            ->assertJson(['message' => 'Unauthenticated.']);
    }

    public function test_staff_user_post_settings_returns_403(): void
    {
        $staffHeaders = $this->loginHeaders('staff');

        $this->withHeaders($staffHeaders)
            ->postJson('/api/settings', [
                'system_name' => 'Staff Rename Attempt',
            ])
            ->assertStatus(403);
    }

    public function test_admin_can_update_system_name_and_upload_and_replace_logo(): void
    {
        Storage::fake('public');
        $adminHeaders = $this->loginHeaders('admin');

        $firstLogo = UploadedFile::fake()->image('brand-logo-1.png', 200, 200);

        $firstResponse = $this->withHeaders($adminHeaders)
            ->post('/api/settings', [
                'system_name' => 'Crystal Clear Water Station',
                'logo' => $firstLogo,
            ], ['Accept' => 'application/json']);

        $firstResponse->assertOk()
            ->assertJsonPath('system_name', 'Crystal Clear Water Station');

        $setting = SystemSetting::firstOrFail();
        $firstStoredPath = $setting->logo_path;

        $this->assertNotNull($firstStoredPath);
        $this->assertStringStartsWith('logos/', $firstStoredPath);
        $this->assertStringEndsWith('/storage/' . $firstStoredPath, $firstResponse->json('logo_url'));
        Storage::disk('public')->assertExists($firstStoredPath);

        // Replace with a second logo and verify the old logo file is deleted
        $secondLogo = UploadedFile::fake()->image('brand-logo-2.jpg', 250, 250);

        $secondResponse = $this->withHeaders($adminHeaders)
            ->post('/api/settings', [
                'system_name' => 'PureFlow Refilling Hub',
                'logo' => $secondLogo,
            ], ['Accept' => 'application/json']);

        $secondResponse->assertOk()
            ->assertJsonPath('system_name', 'PureFlow Refilling Hub');

        $setting->refresh();
        $secondStoredPath = $setting->logo_path;

        $this->assertNotNull($secondStoredPath);
        $this->assertNotSame($firstStoredPath, $secondStoredPath);
        Storage::disk('public')->assertMissing($firstStoredPath);
        Storage::disk('public')->assertExists($secondStoredPath);

        // Confirm public GET reflects updated branding
        $this->getJson('/api/settings')
            ->assertOk()
            ->assertJsonPath('system_name', 'PureFlow Refilling Hub')
            ->assertJsonPath('logo_url', $secondResponse->json('logo_url'));
    }

    public function test_admin_can_remove_custom_logo_with_remove_logo_flag(): void
    {
        Storage::fake('public');
        $adminHeaders = $this->loginHeaders('admin');

        // Upload an initial custom logo
        $logo = UploadedFile::fake()->image('custom-logo.png', 180, 180);

        $this->withHeaders($adminHeaders)
            ->post('/api/settings', [
                'system_name' => 'Oceanic Water POS',
                'logo' => $logo,
            ], ['Accept' => 'application/json'])
            ->assertOk();

        $storedPath = SystemSetting::firstOrFail()->logo_path;
        $this->assertNotNull($storedPath);
        Storage::disk('public')->assertExists($storedPath);

        // Remove custom logo using remove_logo = true
        $removeResponse = $this->withHeaders($adminHeaders)
            ->post('/api/settings', [
                'system_name' => 'Oceanic Water POS',
                'remove_logo' => 'true',
            ], ['Accept' => 'application/json']);

        $removeResponse->assertOk()
            ->assertExactJson([
                'system_name' => 'Oceanic Water POS',
                'logo_url' => null,
            ]);

        $this->assertNull(SystemSetting::firstOrFail()->logo_path);
        Storage::disk('public')->assertMissing($storedPath);
    }

    public function test_validation_rejects_empty_system_name_and_invalid_logo_file_type(): void
    {
        Storage::fake('public');
        $adminHeaders = $this->loginHeaders('admin');

        // Empty system_name -> 422
        $this->withHeaders($adminHeaders)
            ->postJson('/api/settings', [
                'system_name' => '',
            ])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['system_name']);

        // Invalid file type (.pdf) -> 422
        $badFile = UploadedFile::fake()->create('document.pdf', 100, 'application/pdf');

        $this->withHeaders($adminHeaders)
            ->post('/api/settings', [
                'system_name' => 'Aqua Springs',
                'logo' => $badFile,
            ], ['Accept' => 'application/json'])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['logo']);

        // Oversized logo (> 2MB) -> 422
        $oversizedLogo = UploadedFile::fake()->image('huge.png')->size(2500);

        $this->withHeaders($adminHeaders)
            ->post('/api/settings', [
                'system_name' => 'Aqua Springs',
                'logo' => $oversizedLogo,
            ], ['Accept' => 'application/json'])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['logo']);
    }
}

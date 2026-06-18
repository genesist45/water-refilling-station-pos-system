<?php

namespace Tests\Feature;

use App\Models\Expense;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Tests\TestCase;

class ExpensesTest extends TestCase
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

    public function test_admin_can_create_expense_and_invalid_payload_returns_422(): void
    {
        $headers = $this->adminHeaders();

        $this->withHeaders($headers)
            ->postJson('/api/expense', [
                'description' => '',
                'amount' => -50,
            ])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['description', 'amount']);

        $response = $this->withHeaders($headers)
            ->postJson('/api/expense', [
                'description' => 'Replacement O-ring gaskets',
                'amount' => 375.50,
            ]);

        $response->assertOk()
            ->assertJsonPath('status', 'success')
            ->assertJsonPath('expense.description', 'Replacement O-ring gaskets');

        $this->assertDatabaseHas('expenses', [
            'description' => 'Replacement O-ring gaskets',
            'amount' => 375.50,
        ]);
    }

    public function test_admin_can_list_expenses_with_pagination_and_accurate_total(): void
    {
        $headers = $this->adminHeaders();
        $expectedTotal = round((float) Expense::sum('amount'), 2);

        // Page 1
        $page1 = $this->withHeaders($headers)
            ->getJson('/api/expenses?page=1&pageSize=5')
            ->assertOk()
            ->assertJsonPath('status', 'success')
            ->assertJsonPath('data.current_page', 1)
            ->assertJsonCount(5, 'data.data');

        $this->assertEquals($expectedTotal, (float) $page1->json('total_expenses'));
        $this->assertGreaterThanOrEqual(12, $page1->json('data.total'));
        $this->assertGreaterThanOrEqual(3, $page1->json('data.last_page'));

        // Page 2
        $this->withHeaders($headers)
            ->getJson('/api/expenses?page=2&pageSize=5')
            ->assertOk()
            ->assertJsonPath('data.current_page', 2)
            ->assertJsonCount(5, 'data.data');

        // Invalid date range returns 422
        $this->withHeaders($headers)
            ->getJson('/api/expenses?start_date=2026-12-27&end_date=2026-12-01')
            ->assertStatus(422);
    }
}

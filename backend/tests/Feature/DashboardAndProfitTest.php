<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\Product;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Tests\TestCase;

class DashboardAndProfitTest extends TestCase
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

    public function test_dashboard_summary_returns_accurate_totals_for_all_ranges(): void
    {
        $headers = $this->adminHeaders();

        foreach (['last_day', 'last_week', 'last_month', 'last_year'] as $range) {
            $response = $this->withHeaders($headers)
                ->getJson("/api/dashboard-summary?range={$range}")
                ->assertOk()
                ->assertJsonPath('status', 'success')
                ->assertJsonStructure([
                    'status',
                    'data' => ['total_sales', 'total_expenses', 'net_profit', 'sales_count'],
                ]);

            $data = $response->json('data');
            $this->assertGreaterThan(0, $data['sales_count'], "Expected seeded sales for {$range}");
            $this->assertGreaterThan(0, $data['total_sales'], "Expected positive sales for {$range}");
            $this->assertEquals(
                round($data['total_sales'] - $data['total_expenses'], 2),
                round($data['net_profit'], 2)
            );
        }
    }

    public function test_dashboard_graph_returns_200_with_mysql_date_format_across_all_ranges(): void
    {
        $headers = $this->adminHeaders();

        foreach (['last_day', 'last_week', 'last_month', 'last_year'] as $range) {
            $response = $this->withHeaders($headers)
                ->getJson("/api/dashboard-graph?range={$range}")
                ->assertOk()
                ->assertJsonStructure([
                    'monthlyData' => [
                        '*' => ['period', 'label', 'sales', 'expenses'],
                    ],
                    'updatedAt',
                ]);

            $points = collect($response->json('monthlyData'));
            $this->assertGreaterThan(0, $points->count(), "Expected graph points for {$range}");
            $this->assertGreaterThan(
                0,
                $points->sum('sales'),
                "Expected non-zero sales sum in graph for {$range}"
            );
            $this->assertGreaterThan(
                0,
                $points->sum('expenses'),
                "Expected non-zero expenses sum in graph for {$range}"
            );
        }
    }

    public function test_profit_monthly_report_returns_200_with_accurate_totals(): void
    {
        $headers = $this->adminHeaders();
        $year = (int) now()->format('Y');

        $initial = $this->withHeaders($headers)
            ->getJson("/api/profit?year={$year}")
            ->assertOk()
            ->assertJsonStructure([
                'data' => [
                    '*' => ['month', 'total_sales', 'total_expenses', 'net_profit'],
                ],
                'current_page',
                'per_page',
                'total',
                'last_page',
                'total_sales',
                'total_expenses',
                'net_profit',
            ])
            ->assertJsonCount(12, 'data');

        $initialSales = (float) $initial->json('total_sales');
        $initialExpenses = (float) $initial->json('total_expenses');
        $initialProfit = (float) $initial->json('net_profit');

        $this->assertGreaterThan(0, $initialSales);
        $this->assertGreaterThan(0, $initialExpenses);
        $this->assertEquals(round($initialSales - $initialExpenses, 2), round($initialProfit, 2));

        // Add one new sale (+500) and one new expense (+125) in current month and confirm report reflects them accurately
        $refillCategory = Category::where('name', 'Refill')->firstOrFail();
        $refill5g = Product::where('name', '5-Gallon Round')
            ->where('category_id', $refillCategory->id)
            ->firstOrFail();

        $this->withHeaders($headers)->postJson('/api/sales', [
            'customer_name' => 'Walk-in',
            'products' => [
                ['product_id' => $refill5g->id, 'quantity' => 20, 'price' => 25.00],
            ],
            'subtotal' => 500.00,
            'discount' => 0,
            'amount_paid' => 500.00,
        ])->assertStatus(201);

        $this->withHeaders($headers)->postJson('/api/expense', [
            'description' => 'Test filter pad',
            'amount' => 125.00,
        ])->assertOk();

        $updated = $this->withHeaders($headers)
            ->getJson("/api/profit?year={$year}")
            ->assertOk();

        $this->assertEquals(round($initialSales + 500, 2), round((float) $updated->json('total_sales'), 2));
        $this->assertEquals(round($initialExpenses + 125, 2), round((float) $updated->json('total_expenses'), 2));
        $this->assertEquals(round($initialProfit + 375, 2), round((float) $updated->json('net_profit'), 2));
    }
}

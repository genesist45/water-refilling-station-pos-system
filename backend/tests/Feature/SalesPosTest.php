<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\Product;
use App\Models\Sale;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Tests\TestCase;

class SalesPosTest extends TestCase
{
    use DatabaseTransactions;

    private function staffHeaders(): array
    {
        $login = $this->postJson('/api/login', [
            'username' => 'staff',
            'password' => 'password',
            'device_name' => 'web',
        ])->assertOk();

        return ['Authorization' => 'Bearer ' . $login->json('token')];
    }

    public function test_can_create_sale_with_walk_in_customer_and_strict_mysql_timestamps(): void
    {
        $headers = $this->staffHeaders();
        $refillCategory = Category::where('name', 'Refill')->firstOrFail();
        $refill5g = Product::where('name', '5-Gallon Round')
            ->where('category_id', $refillCategory->id)
            ->firstOrFail();

        $response = $this->withHeaders($headers)
            ->postJson('/api/sales', [
                'customer_name' => 'Walk-in',
                'products' => [
                    [
                        'product_id' => $refill5g->id,
                        'quantity' => 4,
                        'price' => (float) $refill5g->price,
                    ],
                ],
                'subtotal' => 100.00,
                'discount' => 0,
                'discount_type' => 'fixed',
                'additional_fee' => 0,
                'amount_paid' => 150.00,
            ]);

        $response->assertStatus(201)
            ->assertJsonPath('status', 'success')
            ->assertJsonPath('data.total', 100)
            ->assertJsonPath('data.change', 50);

        $saleId = $response->json('data.sale.id');
        $sale = Sale::with('saleProducts')->findOrFail($saleId);

        $this->assertNotNull($sale->created_at);
        $this->assertCount(1, $sale->saleProducts);
        $this->assertNotNull($sale->saleProducts->first()->created_at);
    }

    public function test_can_create_sale_with_named_customer_discount_and_additional_fee(): void
    {
        $headers = $this->staffHeaders();
        $refillCategory = Category::where('name', 'Refill')->firstOrFail();
        $itemCategory = Category::where('name', 'Item')->firstOrFail();

        $refill5g = Product::where('name', '5-Gallon Round')
            ->where('category_id', $refillCategory->id)
            ->firstOrFail();
        $item5g = Product::where('name', '5-Gallon Round')
            ->where('category_id', $itemCategory->id)
            ->firstOrFail();

        // Subtotal = (4 * 25) + (1 * 300) = 400; 10% discount = 40; additional_fee = 20 -> total = 380; paid = 400 -> change = 20
        $response = $this->withHeaders($headers)
            ->postJson('/api/sales', [
                'customer_name' => 'Blue Lagoon Residence',
                'products' => [
                    ['product_id' => $refill5g->id, 'quantity' => 4, 'price' => 25.00],
                    ['product_id' => $item5g->id, 'quantity' => 1, 'price' => 300.00],
                ],
                'subtotal' => 400.00,
                'discount' => 10,
                'discount_type' => 'percentage',
                'additional_fee' => 20.00,
                'amount_paid' => 400.00,
            ]);

        $response->assertStatus(201)
            ->assertJsonPath('status', 'success')
            ->assertJsonPath('data.total', 380)
            ->assertJsonPath('data.change', 20)
            ->assertJsonPath('data.sale.customer.name', 'Blue Lagoon Residence');

        $this->assertDatabaseHas('customers', ['name' => 'Blue Lagoon Residence']);
        $this->assertDatabaseHas('sales', [
            'id' => $response->json('data.sale.id'),
            'subtotal' => 400.00,
            'discount' => 40.00,
            'additional_fee' => 20.00,
            'amount_paid' => 400.00,
        ]);
    }

    public function test_sale_deducts_tracked_item_stock_and_preserves_untracked_refill_stock(): void
    {
        $headers = $this->staffHeaders();
        $refillCategory = Category::where('name', 'Refill')->firstOrFail();
        $itemCategory = Category::where('name', 'Item')->firstOrFail();

        $refill5g = Product::where('name', '5-Gallon Round')
            ->where('category_id', $refillCategory->id)
            ->firstOrFail();
        $item5g = Product::where('name', '5-Gallon Round')
            ->where('category_id', $itemCategory->id)
            ->firstOrFail();

        $initialRefillStock = (int) $refill5g->stock_quantity;
        $initialItemStock = (int) $item5g->stock_quantity;

        $this->withHeaders($headers)
            ->postJson('/api/sales', [
                'customer_name' => 'Walk-in',
                'products' => [
                    ['product_id' => $refill5g->id, 'quantity' => 5, 'price' => 25.00],
                    ['product_id' => $item5g->id, 'quantity' => 3, 'price' => 300.00],
                ],
                'subtotal' => 1025.00,
                'discount' => 0,
                'discount_type' => 'fixed',
                'amount_paid' => 1100.00,
            ])
            ->assertStatus(201);

        $this->assertEquals($initialRefillStock, (int) $refill5g->fresh()->stock_quantity);
        $this->assertEquals($initialItemStock - 3, (int) $item5g->fresh()->stock_quantity);
    }

    public function test_sale_rejects_insufficient_stock_insufficient_payment_and_invalid_payload_with_422(): void
    {
        $headers = $this->staffHeaders();
        $itemCategory = Category::where('name', 'Item')->firstOrFail();
        $item5g = Product::where('name', '5-Gallon Round')
            ->where('category_id', $itemCategory->id)
            ->firstOrFail();

        $salesBefore = Sale::count();
        $stockBefore = (int) $item5g->stock_quantity;

        // Insufficient stock -> 422 and full rollback
        $this->withHeaders($headers)
            ->postJson('/api/sales', [
                'customer_name' => 'Walk-in',
                'products' => [
                    ['product_id' => $item5g->id, 'quantity' => $stockBefore + 500, 'price' => 300.00],
                ],
                'subtotal' => ($stockBefore + 500) * 300.00,
                'discount' => 0,
                'amount_paid' => ($stockBefore + 500) * 300.00,
            ])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['products']);

        // Insufficient payment -> 422 and full rollback
        $this->withHeaders($headers)
            ->postJson('/api/sales', [
                'customer_name' => 'Walk-in',
                'products' => [
                    ['product_id' => $item5g->id, 'quantity' => 1, 'price' => 300.00],
                ],
                'subtotal' => 300.00,
                'discount' => 0,
                'amount_paid' => 100.00,
            ])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['amount_paid']);

        // Invalid payload (empty products) -> 422
        $this->withHeaders($headers)
            ->postJson('/api/sales', [
                'customer_name' => 'Walk-in',
                'products' => [],
                'subtotal' => 0,
                'amount_paid' => 0,
            ])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['products']);

        $this->assertSame($salesBefore, Sale::count());
        $this->assertEquals($stockBefore, (int) $item5g->fresh()->stock_quantity);
    }

    public function test_sales_history_pagination_and_date_filtering(): void
    {
        $headers = $this->staffHeaders();

        // Page 1
        $page1 = $this->withHeaders($headers)
            ->getJson('/api/sales?page=1&pageSize=10')
            ->assertOk()
            ->assertJsonPath('status', 'success')
            ->assertJsonPath('data.current_page', 1)
            ->assertJsonCount(10, 'data.data');

        $this->assertGreaterThanOrEqual(16, $page1->json('data.total'));
        $this->assertGreaterThanOrEqual(2, $page1->json('data.last_page'));
        $this->assertGreaterThan(0, $page1->json('total_sales_amount'));

        // Page 2
        $page2 = $this->withHeaders($headers)
            ->getJson('/api/sales?page=2&pageSize=10')
            ->assertOk()
            ->assertJsonPath('data.current_page', 2);

        $this->assertGreaterThanOrEqual(6, count($page2->json('data.data')));

        // Date range filter (last 7 days)
        $start = now()->subDays(7)->format('Y-m-d');
        $end = now()->format('Y-m-d');
        $filtered = $this->withHeaders($headers)
            ->getJson("/api/sales?start_date={$start}&end_date={$end}&pageSize=50")
            ->assertOk();

        $this->assertGreaterThan(0, $filtered->json('data.total'));
        $this->assertLessThan($page1->json('data.total'), $filtered->json('data.total'));

        // Invalid reversed date range -> 422
        $this->withHeaders($headers)
            ->getJson("/api/sales?start_date={$end}&end_date={$start}")
            ->assertStatus(422);
    }
}

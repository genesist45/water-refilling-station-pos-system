<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\Product;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Tests\TestCase;

class InventoryAndStockTest extends TestCase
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

    public function test_can_list_products_and_categories(): void
    {
        $headers = $this->adminHeaders();

        $this->withHeaders($headers)
            ->getJson('/api/categories')
            ->assertOk()
            ->assertJsonPath('status', 'success')
            ->assertJsonFragment(['name' => 'Refill'])
            ->assertJsonFragment(['name' => 'Item']);

        $productsResponse = $this->withHeaders($headers)
            ->getJson('/api/products')
            ->assertOk();

        $expectedActiveCount = Product::where('isActive', 1)->count();
        $this->assertIsArray($productsResponse->json());
        $this->assertCount($expectedActiveCount, $productsResponse->json());
        $this->assertGreaterThan(0, $expectedActiveCount);
    }

    public function test_can_add_product_and_reject_duplicate_in_same_category(): void
    {
        $headers = $this->adminHeaders();
        $refillCategory = Category::where('name', 'Refill')->firstOrFail();
        $itemCategory = Category::where('name', 'Item')->firstOrFail();

        $this->withHeaders($headers)
            ->postJson('/api/product', [
                'name' => 'Alkaline 5-Gallon',
                'price' => 35.00,
                'category_id' => $refillCategory->id,
                'stock_quantity' => 0,
            ])
            ->assertOk()
            ->assertJsonPath('status', 'success')
            ->assertJsonPath('product.track_stock', false);

        $this->withHeaders($headers)
            ->postJson('/api/product', [
                'name' => 'Water Dispenser Faucet',
                'price' => 120.00,
                'category_id' => $itemCategory->id,
                'stock_quantity' => 30,
            ])
            ->assertOk()
            ->assertJsonPath('status', 'success')
            ->assertJsonPath('product.track_stock', true);

        // Duplicate in same category must return 409
        $this->withHeaders($headers)
            ->postJson('/api/product', [
                'name' => 'Water Dispenser Faucet',
                'price' => 125.00,
                'category_id' => $itemCategory->id,
                'stock_quantity' => 10,
            ])
            ->assertStatus(409);
    }

    public function test_can_update_seeded_products_with_same_name_across_different_categories(): void
    {
        $headers = $this->adminHeaders();
        $refillCategory = Category::where('name', 'Refill')->firstOrFail();
        $itemCategory = Category::where('name', 'Item')->firstOrFail();

        $refill5g = Product::where('name', '5-Gallon Round')
            ->where('category_id', $refillCategory->id)
            ->firstOrFail();

        $item5g = Product::where('name', '5-Gallon Round')
            ->where('category_id', $itemCategory->id)
            ->firstOrFail();

        // Editing Refill product while Item product shares the same name must succeed
        $this->withHeaders($headers)
            ->putJson("/api/product/{$refill5g->id}", [
                'name' => '5-Gallon Round',
                'price' => 28.00,
                'category_id' => $refillCategory->id,
            ])
            ->assertOk()
            ->assertJsonPath('status', 'success')
            ->assertJsonPath('product.price', '28.00');

        // Editing Item product while Refill product shares the same name must succeed
        $this->withHeaders($headers)
            ->putJson("/api/product/{$item5g->id}", [
                'name' => '5-Gallon Round',
                'price' => 320.00,
                'category_id' => $itemCategory->id,
            ])
            ->assertOk()
            ->assertJsonPath('status', 'success')
            ->assertJsonPath('product.price', '320.00');

        // Renaming to collide within the SAME category must fail with 422
        $this->withHeaders($headers)
            ->putJson("/api/product/{$item5g->id}", [
                'name' => '2.5-Gallon',
                'price' => 320.00,
                'category_id' => $itemCategory->id,
            ])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['name']);
    }

    public function test_stock_in_and_stock_out_updates_and_prevents_negative_stock(): void
    {
        $headers = $this->adminHeaders();
        $itemCategory = Category::where('name', 'Item')->firstOrFail();

        $item = Product::where('name', '5-Gallon Round')
            ->where('category_id', $itemCategory->id)
            ->firstOrFail();

        $initialStock = (int) $item->stock_quantity;

        // Stock-in
        $this->withHeaders($headers)
            ->putJson("/api/product/{$item->id}/update-stock", [
                'stockAction' => 'stock-in',
                'toStock' => 15,
            ])
            ->assertOk()
            ->assertJsonPath('status', 'success');

        $this->assertEquals($initialStock + 15, $item->fresh()->stock_quantity);

        // Stock-out
        $this->withHeaders($headers)
            ->putJson("/api/product/{$item->id}/update-stock", [
                'stockAction' => 'stock-out',
                'toStock' => 5,
            ])
            ->assertOk()
            ->assertJsonPath('status', 'success');

        $currentStock = $initialStock + 10;
        $this->assertEquals($currentStock, $item->fresh()->stock_quantity);

        // Deducting more than available must fail with 400 and keep stock unchanged
        $this->withHeaders($headers)
            ->putJson("/api/product/{$item->id}/update-stock", [
                'stockAction' => 'stock-out',
                'toStock' => $currentStock + 50,
            ])
            ->assertStatus(400)
            ->assertJsonPath('status', 'error');

        $this->assertEquals($currentStock, $item->fresh()->stock_quantity);

        // Negative or zero toStock must fail validation (422)
        $this->withHeaders($headers)
            ->putJson("/api/product/{$item->id}/update-stock", [
                'stockAction' => 'stock-out',
                'toStock' => -5,
            ])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['toStock']);
    }

    public function test_low_stock_threshold_update_and_alert_endpoint(): void
    {
        $headers = $this->adminHeaders();

        // Seeded threshold is 10; tracked stocks are 75 and 87 -> no low-stock alerts initially
        $this->withHeaders($headers)
            ->getJson('/api/alert/low_stock_products')
            ->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonPath('threshold', 10)
            ->assertJsonCount(0, 'data');

        // Raise threshold to 80 -> 5-Gallon Round Item (stock 75) should trigger alert, 2.5-Gallon Item (87) should not
        $this->withHeaders($headers)
            ->putJson('/api/low_stock/update', [
                'low_stock_threshold' => 80,
            ])
            ->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonPath('threshold', 80);

        $alertResponse = $this->withHeaders($headers)
            ->getJson('/api/alert/low_stock_products')
            ->assertOk()
            ->assertJsonPath('threshold', 80);

        $alertedNames = collect($alertResponse->json('data'))->pluck('name')->all();
        $this->assertContains('5-Gallon Round', $alertedNames);
        $this->assertCount(1, $alertedNames);
    }
}

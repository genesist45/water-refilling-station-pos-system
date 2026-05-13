<?php

namespace Database\Seeders;

use App\Models\Category;
use App\Models\Customer;
use App\Models\Product;
use App\Models\Sale;
use App\Models\SaleProduct;
use App\Models\User;
use Illuminate\Database\Seeder;

class SampleSalesSeeder extends Seeder
{
    public function run(): void
    {
        if (Sale::exists()) {
            return;
        }

        $admin = User::where('username', 'admin')->firstOrFail();
        $staff = User::where('username', 'staff')->first() ?? $admin;

        $refillCategory = Category::where('name', 'Refill')->firstOrFail();
        $itemCategory = Category::where('name', 'Item')->firstOrFail();

        $refill5g = Product::where('name', '5-Gallon Round')
            ->where('category_id', $refillCategory->id)
            ->firstOrFail();
        $refill25g = Product::where('name', '2.5-Gallon')
            ->where('category_id', $refillCategory->id)
            ->firstOrFail();
        $item5g = Product::where('name', '5-Gallon Round')
            ->where('category_id', $itemCategory->id)
            ->firstOrFail();
        $item25g = Product::where('name', '2.5-Gallon')
            ->where('category_id', $itemCategory->id)
            ->firstOrFail();

        $customers = Customer::all()->keyBy('name');

        $salesDefinitions = [
            [
                'user' => $staff,
                'customer' => 'Walk-in',
                'created_at' => now()->subHours(2),
                'items' => [[$refill5g, 4], [$refill25g, 2]],
                'discount' => 0,
                'amount_paid' => 150.00,
            ],
            [
                'user' => $staff,
                'customer' => 'Maria Santos',
                'created_at' => now()->subHours(5),
                'items' => [[$refill5g, 6], [$item5g, 1]],
                'discount' => 0,
                'amount_paid' => 500.00,
            ],
            [
                'user' => $admin,
                'customer' => 'Barangay Hall Office',
                'created_at' => now()->subHours(8),
                'items' => [[$refill5g, 20], [$item5g, 2]],
                'discount' => 50.00,
                'amount_paid' => 1100.00,
            ],
            [
                'user' => $staff,
                'customer' => 'Sunshine Sari-Sari Store',
                'created_at' => now()->subDays(1)->setTime(10, 15),
                'items' => [[$refill5g, 15], [$refill25g, 5]],
                'discount' => 0,
                'amount_paid' => 500.00,
            ],
            [
                'user' => $staff,
                'customer' => 'Juan Dela Cruz',
                'created_at' => now()->subDays(2)->setTime(14, 30),
                'items' => [[$refill5g, 8], [$item25g, 1]],
                'discount' => 0,
                'amount_paid' => 400.00,
            ],
            [
                'user' => $admin,
                'customer' => 'Greenfield Carenderia',
                'created_at' => now()->subDays(4)->setTime(9, 45),
                'items' => [[$refill5g, 25], [$item5g, 2]],
                'discount' => 25.00,
                'amount_paid' => 1200.00,
            ],
            [
                'user' => $staff,
                'customer' => 'Elena Reyes',
                'created_at' => now()->subDays(6)->setTime(16, 10),
                'items' => [[$refill5g, 5], [$refill25g, 3]],
                'discount' => 0,
                'amount_paid' => 200.00,
            ],
            [
                'user' => $staff,
                'customer' => 'Walk-in',
                'created_at' => now()->subDays(10)->setTime(11, 20),
                'items' => [[$refill5g, 3], [$item25g, 1]],
                'discount' => 0,
                'amount_paid' => 300.00,
            ],
            [
                'user' => $admin,
                'customer' => 'Carlos Mendoza',
                'created_at' => now()->subDays(16)->setTime(15, 0),
                'items' => [[$refill5g, 12], [$item5g, 2]],
                'discount' => 0,
                'amount_paid' => 1000.00,
            ],
            [
                'user' => $staff,
                'customer' => 'Barangay Hall Office',
                'created_at' => now()->subDays(22)->setTime(8, 50),
                'items' => [[$refill5g, 30], [$item25g, 2]],
                'discount' => 50.00,
                'amount_paid' => 1100.00,
            ],
            [
                'user' => $staff,
                'customer' => 'Sunshine Sari-Sari Store',
                'created_at' => now()->subDays(27)->setTime(13, 40),
                'items' => [[$refill5g, 18], [$refill25g, 4]],
                'discount' => 0,
                'amount_paid' => 500.00,
            ],
            [
                'user' => $admin,
                'customer' => 'Greenfield Carenderia',
                'created_at' => now()->subMonths(1)->setTime(10, 0),
                'items' => [[$refill5g, 40], [$item5g, 4], [$item25g, 2]],
                'discount' => 100.00,
                'amount_paid' => 2500.00,
            ],
            [
                'user' => $admin,
                'customer' => 'Barangay Hall Office',
                'created_at' => now()->subMonths(2)->setTime(11, 30),
                'items' => [[$refill5g, 50], [$item5g, 3]],
                'discount' => 100.00,
                'amount_paid' => 2100.00,
            ],
            [
                'user' => $staff,
                'customer' => 'Sunshine Sari-Sari Store',
                'created_at' => now()->subMonths(3)->setTime(14, 15),
                'items' => [[$refill5g, 45], [$item5g, 4], [$item25g, 3]],
                'discount' => 100.00,
                'amount_paid' => 2800.00,
            ],
            [
                'user' => $admin,
                'customer' => 'Maria Santos',
                'created_at' => now()->subMonths(4)->setTime(9, 25),
                'items' => [[$refill5g, 35], [$item5g, 3], [$item25g, 2]],
                'discount' => 50.00,
                'amount_paid' => 2200.00,
            ],
            [
                'user' => $staff,
                'customer' => 'Carlos Mendoza',
                'created_at' => now()->subMonths(5)->setTime(15, 45),
                'items' => [[$refill5g, 32], [$item5g, 4], [$item25g, 2]],
                'discount' => 50.00,
                'amount_paid' => 2400.00,
            ],
        ];

        foreach ($salesDefinitions as $def) {
            $customer = $customers->get($def['customer'])
                ?? Customer::firstOrCreate(['name' => $def['customer']]);

            $subtotal = 0;
            foreach ($def['items'] as [$product, $qty]) {
                $subtotal += (float) $product->price * $qty;
            }

            $sale = Sale::create([
                'user_id' => $def['user']->id,
                'customer_id' => $customer->id,
                'subtotal' => round($subtotal, 2),
                'additional_fee' => 0.00,
                'discount' => $def['discount'],
                'amount_paid' => $def['amount_paid'],
                'created_at' => $def['created_at'],
            ]);

            foreach ($def['items'] as [$product, $qty]) {
                SaleProduct::create([
                    'sale_id' => $sale->id,
                    'product_id' => $product->id,
                    'quantity' => $qty,
                    'total_price' => round((float) $product->price * $qty, 2),
                    'created_at' => $def['created_at'],
                ]);

                if ($product->track_stock) {
                    $product->decrement('stock_quantity', $qty);
                }
            }
        }
    }
}

<?php

namespace Database\Seeders;

use App\Models\Expense;
use App\Models\User;
use Illuminate\Database\Seeder;

class SampleExpensesSeeder extends Seeder
{
    public function run(): void
    {
        if (Expense::exists()) {
            return;
        }

        $admin = User::where('username', 'admin')->firstOrFail();

        $expenses = [
            [
                'description' => 'Delivery tricycle fuel refill',
                'amount' => 180.00,
                'created_at' => now()->subHours(4),
            ],
            [
                'description' => '5-gallon container caps & heat-shrink seals (pack)',
                'amount' => 250.00,
                'created_at' => now()->subDays(2)->setTime(11, 0),
            ],
            [
                'description' => 'Sanitizing solution & container brushes',
                'amount' => 320.00,
                'created_at' => now()->subDays(5)->setTime(13, 30),
            ],
            [
                'description' => 'Thermal receipt paper rolls (10 pcs)',
                'amount' => 240.00,
                'created_at' => now()->subDays(11)->setTime(10, 15),
            ],
            [
                'description' => 'Sediment pre-filter cartridge replacement',
                'amount' => 450.00,
                'created_at' => now()->subDays(18)->setTime(15, 0),
            ],
            [
                'description' => 'Staff delivery meal & transport allowance',
                'amount' => 350.00,
                'created_at' => now()->subDays(25)->setTime(17, 0),
            ],
            [
                'description' => 'Monthly water utility bill',
                'amount' => 1200.00,
                'created_at' => now()->subMonths(1)->setTime(9, 0),
            ],
            [
                'description' => 'Electricity bill (pumps & filtration system)',
                'amount' => 1450.00,
                'created_at' => now()->subMonths(1)->subDays(3)->setTime(10, 30),
            ],
            [
                'description' => 'Activated carbon filter replacement',
                'amount' => 850.00,
                'created_at' => now()->subMonths(2)->setTime(14, 0),
            ],
            [
                'description' => 'Monthly water & electricity utilities',
                'amount' => 1800.00,
                'created_at' => now()->subMonths(3)->setTime(10, 0),
            ],
            [
                'description' => 'Microbiological water quality testing fee',
                'amount' => 950.00,
                'created_at' => now()->subMonths(4)->setTime(11, 45),
            ],
            [
                'description' => 'UV sterilizer lamp maintenance & fittings',
                'amount' => 1100.00,
                'created_at' => now()->subMonths(5)->setTime(13, 20),
            ],
        ];

        foreach ($expenses as $expense) {
            Expense::create([
                'user_id' => $admin->id,
                'description' => $expense['description'],
                'amount' => $expense['amount'],
                'created_at' => $expense['created_at'],
            ]);
        }
    }
}

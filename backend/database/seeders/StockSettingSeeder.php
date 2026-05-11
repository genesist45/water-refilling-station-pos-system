<?php

namespace Database\Seeders;

use App\Models\StockSetting;
use Illuminate\Database\Seeder;

class StockSettingSeeder extends Seeder
{
    public function run(): void
    {
        if (!StockSetting::exists()) {
            StockSetting::create([
                'low_stock_threshold' => 10,
            ]);
        }
    }
}

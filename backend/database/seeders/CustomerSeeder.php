<?php

namespace Database\Seeders;

use App\Models\Customer;
use Illuminate\Database\Seeder;

class CustomerSeeder extends Seeder
{
    public function run(): void
    {
        $customers = [
            'Walk-in',
            'Maria Santos',
            'Juan Dela Cruz',
            'Barangay Hall Office',
            'Sunshine Sari-Sari Store',
            'Elena Reyes',
            'Carlos Mendoza',
            'Greenfield Carenderia',
        ];

        foreach ($customers as $name) {
            Customer::firstOrCreate(['name' => $name]);
        }
    }
}

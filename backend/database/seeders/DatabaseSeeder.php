<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $this->call(CategorySeeder::class);

        User::updateOrCreate(
            ['email' => 'admin@communityevent.test'],
            [
                'name' => 'Admin Utama',
                'password' => Hash::make('admin12345'),
                'role' => 'admin',
                'is_active' => true,
            ],
        );
    }
}

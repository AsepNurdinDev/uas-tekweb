<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\Event;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class SitemapTest extends TestCase
{
    use RefreshDatabase;

    public function test_sitemap_lists_only_publicly_visible_events(): void
    {
        $admin = User::create([
            'name' => 'Admin Sitemap',
            'email' => 'admin-sitemap@test.local',
            'password' => Hash::make('password123'),
            'role' => 'admin',
            'is_active' => true,
        ]);

        $category = Category::create([
            'name' => 'Workshop',
            'slug' => 'workshop',
            'is_active' => true,
        ]);

        Event::create([
            'user_id' => $admin->id,
            'category_id' => $category->id,
            'title' => 'Workshop Publik',
            'slug' => 'workshop-publik',
            'description' => 'Event publik yang sudah disetujui dan tayang.',
            'venue_name' => 'Aula Utama',
            'address' => 'Jl. Merdeka No. 1',
            'city' => 'Denpasar',
            'starts_at' => now()->addDays(10),
            'ends_at' => now()->addDays(10)->addHours(3),
            'organizer_name' => 'Komunitas Dev',
            'status' => 'approved',
            'is_published' => true,
            'approved_by' => $admin->id,
            'approved_at' => now(),
        ]);

        Event::create([
            'user_id' => $admin->id,
            'category_id' => $category->id,
            'title' => 'Event Pending Rahasia',
            'slug' => 'event-pending-rahasia',
            'description' => 'Event yang masih menunggu persetujuan admin.',
            'venue_name' => 'Ruang Rapat',
            'address' => 'Jl. Sudirman No. 2',
            'city' => 'Denpasar',
            'starts_at' => now()->addDays(15),
            'ends_at' => now()->addDays(15)->addHours(2),
            'organizer_name' => 'Komunitas Dev',
            'status' => 'pending',
            'is_published' => false,
        ]);

        $response = $this->get('/sitemap.xml');

        $response->assertStatus(200);
        $this->assertStringContainsString('application/xml', (string) $response->headers->get('Content-Type'));
        $response->assertSee('/events/workshop-publik', false);
        $response->assertDontSee('/events/event-pending-rahasia', false);
    }
}

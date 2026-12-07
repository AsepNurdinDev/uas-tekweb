<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\Event;
use App\Models\TicketType;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class TicketSalePeriodTest extends TestCase
{
    use RefreshDatabase;

    private function createPublishedEventWithTickets(): array
    {
        $admin = User::create([
            'name' => 'Admin Test',
            'email' => 'admin@test.local',
            'password' => Hash::make('password123'),
            'role' => 'admin',
            'is_active' => true,
        ]);

        $buyer = User::create([
            'name' => 'Buyer Test',
            'email' => 'buyer@test.local',
            'password' => Hash::make('password123'),
            'role' => 'user',
            'is_active' => true,
        ]);

        $category = Category::create([
            'name' => 'Seminar',
            'slug' => 'seminar',
            'is_active' => true,
        ]);

        $event = Event::create([
            'user_id' => $admin->id,
            'category_id' => $category->id,
            'title' => 'Konferensi Komunitas',
            'slug' => 'konferensi-komunitas',
            'description' => 'Deskripsi lengkap konferensi komunitas tahunan.',
            'venue_name' => 'Gedung Serbaguna',
            'address' => 'Jl. Merdeka No. 1',
            'city' => 'Denpasar',
            'starts_at' => now()->addDays(30),
            'ends_at' => now()->addDays(30)->addHours(4),
            'organizer_name' => 'Komunitas Tech',
            'status' => 'approved',
            'is_published' => true,
            'approved_by' => $admin->id,
            'approved_at' => now(),
        ]);

        $earlyBirdExpired = TicketType::create([
            'event_id' => $event->id,
            'name' => 'Early Bird',
            'price' => 50000,
            'quota' => 50,
            'sold' => 10,
            'sales_starts_at' => now()->subDays(15),
            'sales_ends_at' => now()->subDay(),
        ]);

        $presaleActive = TicketType::create([
            'event_id' => $event->id,
            'name' => 'Presale 1',
            'price' => 75000,
            'quota' => 20,
            'sold' => 5,
            'sales_starts_at' => now()->subHours(2),
            'sales_ends_at' => now()->addDays(10),
        ]);

        $presaleSoldOut = TicketType::create([
            'event_id' => $event->id,
            'name' => 'Presale 1 VIP',
            'price' => 120000,
            'quota' => 10,
            'sold' => 10,
            'sales_starts_at' => now()->subHours(2),
            'sales_ends_at' => now()->addDays(10),
        ]);

        $presaleUpcoming = TicketType::create([
            'event_id' => $event->id,
            'name' => 'Presale 2',
            'price' => 100000,
            'quota' => 100,
            'sold' => 0,
            'sales_starts_at' => now()->addDays(10),
            'sales_ends_at' => now()->addDays(29),
        ]);

        return compact(
            'admin',
            'buyer',
            'category',
            'event',
            'earlyBirdExpired',
            'presaleActive',
            'presaleSoldOut',
            'presaleUpcoming'
        );
    }

    public function test_event_resource_exposes_ticket_sale_period_and_status(): void
    {
        $data = $this->createPublishedEventWithTickets();

        $res = $this->getJson("/api/v1/events/{$data['event']->slug}");

        $res->assertStatus(200);
        $tickets = collect($res->json('data.ticket_types'))->keyBy('name');

        $this->assertEquals('expired', $tickets['Early Bird']['sale_status']);
        $this->assertFalse($tickets['Early Bird']['is_on_sale']);

        $this->assertEquals('on_sale', $tickets['Presale 1']['sale_status']);
        $this->assertTrue($tickets['Presale 1']['is_on_sale']);

        $this->assertEquals('sold_out', $tickets['Presale 1 VIP']['sale_status']);
        $this->assertFalse($tickets['Presale 1 VIP']['is_on_sale']);

        $this->assertEquals('upcoming', $tickets['Presale 2']['sale_status']);
        $this->assertFalse($tickets['Presale 2']['is_on_sale']);
    }

    public function test_user_can_order_ticket_when_within_period_and_in_stock(): void
    {
        $data = $this->createPublishedEventWithTickets();

        $res = $this->actingAs($data['buyer'])
            ->postJson("/api/v1/events/{$data['event']->id}/orders", [
                'items' => [
                    ['ticket_type_id' => $data['presaleActive']->id, 'quantity' => 2],
                ],
            ]);

        $res->assertStatus(201);
        $this->assertEquals(7, $data['presaleActive']->fresh()->sold);
    }

    public function test_user_cannot_order_expired_ticket_even_with_remaining_stock(): void
    {
        $data = $this->createPublishedEventWithTickets();

        $res = $this->actingAs($data['buyer'])
            ->postJson("/api/v1/events/{$data['event']->id}/orders", [
                'items' => [
                    ['ticket_type_id' => $data['earlyBirdExpired']->id, 'quantity' => 1],
                ],
            ]);

        $res->assertStatus(422);
        $this->assertEquals(10, $data['earlyBirdExpired']->fresh()->sold);
    }

    public function test_user_cannot_order_sold_out_ticket_even_when_period_is_active(): void
    {
        $data = $this->createPublishedEventWithTickets();

        $res = $this->actingAs($data['buyer'])
            ->postJson("/api/v1/events/{$data['event']->id}/orders", [
                'items' => [
                    ['ticket_type_id' => $data['presaleSoldOut']->id, 'quantity' => 1],
                ],
            ]);

        $res->assertStatus(422);
        $this->assertEquals(10, $data['presaleSoldOut']->fresh()->sold);
    }

    public function test_user_cannot_order_upcoming_ticket_before_sale_starts(): void
    {
        $data = $this->createPublishedEventWithTickets();

        $res = $this->actingAs($data['buyer'])
            ->postJson("/api/v1/events/{$data['event']->id}/orders", [
                'items' => [
                    ['ticket_type_id' => $data['presaleUpcoming']->id, 'quantity' => 1],
                ],
            ]);

        $res->assertStatus(422);
        $this->assertEquals(0, $data['presaleUpcoming']->fresh()->sold);
    }

    public function test_admin_cannot_create_ticket_whose_sale_period_exceeds_event_start(): void
    {
        $data = $this->createPublishedEventWithTickets();

        $res = $this->actingAs($data['admin'])->postJson('/api/v1/admin/events', [
            'category_id' => $data['category']->id,
            'title' => 'Event Periode Invalid',
            'description' => 'Deskripsi lengkap event dengan jadwal penjualan yang tidak valid.',
            'venue_name' => 'Aula Utama',
            'address' => 'Jl. Sudirman No. 10',
            'city' => 'Denpasar',
            'starts_at' => now()->addDays(20)->format('Y-m-d H:i:s'),
            'ends_at' => now()->addDays(20)->addHours(3)->format('Y-m-d H:i:s'),
            'organizer_name' => 'Komunitas Dev',
            'ticket_types' => [
                [
                    'name' => 'Early Bird',
                    'price' => 50000,
                    'quota' => 50,
                    'sales_starts_at' => now()->addDay()->format('Y-m-d H:i:s'),
                    'sales_ends_at' => now()->addDays(25)->format('Y-m-d H:i:s'),
                ],
            ],
        ]);

        $res->assertStatus(422)->assertJsonValidationErrors(['ticket_types.0.sales_ends_at']);
    }
}

<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\Event;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class AiChatTest extends TestCase
{
    use RefreshDatabase;

    public function test_ai_chat_validates_required_message(): void
    {
        $response = $this->postJson('/api/v1/ai/chat', []);

        $response->assertStatus(422)
            ->assertJsonValidationErrors(['message']);
    }

    public function test_ai_chat_returns_503_when_api_key_is_missing(): void
    {
        config(['services.gemini.api_key' => '']);

        $response = $this->postJson('/api/v1/ai/chat', [
            'message' => 'Event apa saja yang tersedia?',
        ]);

        $response->assertStatus(503)
            ->assertJsonFragment(['message' => 'GEMINI_API_KEY belum dikonfigurasi di backend/.env. Tambahkan API key Gemini terlebih dahulu.']);
    }

    public function test_ai_chat_injects_only_public_events_and_excludes_personal_user_data(): void
    {
        config([
            'services.gemini.api_key' => 'fake-test-gemini-key',
            'services.gemini.model' => 'gemini-2.5-flash',
        ]);

        $user = User::create([
            'name' => 'Catur Santoso',
            'email' => 'catur@example.com',
            'password' => 'password123',
            'role' => 'user',
        ]);

        $category = Category::create([
            'name' => 'Workshop',
            'slug' => 'workshop',
            'is_active' => true,
        ]);

        $event = Event::create([
            'user_id' => $user->id,
            'category_id' => $category->id,
            'title' => 'Workshop Laravel & AI',
            'slug' => 'workshop-laravel-ai-test01',
            'description' => 'Belajar integrasi AI dengan database Laravel.',
            'venue_name' => 'Gedung FTK',
            'address' => 'Jl. Udayana No. 11',
            'city' => 'Singaraja',
            'starts_at' => now()->addDays(5),
            'ends_at' => now()->addDays(5)->addHours(4),
            'organizer_name' => 'Komunitas Dev',
            'status' => 'approved',
            'is_published' => true,
        ]);

        $event->ticketTypes()->create([
            'name' => 'Reguler',
            'price' => 50000,
            'quota' => 50,
            'sold' => 10,
        ]);

        Http::fake([
            'https://generativelanguage.googleapis.com/*' => Http::response([
                'candidates' => [
                    [
                        'content' => [
                            'parts' => [
                                ['text' => 'Saat ini tersedia event Workshop Laravel & AI di Singaraja dengan sisa 40 tiket.'],
                            ],
                        ],
                    ],
                ],
            ], 200),
        ]);

        $response = $this->actingAs($user, 'sanctum')->postJson('/api/v1/ai/chat', [
            'message' => 'Event apa saja yang tersedia?',
            'history' => [
                ['role' => 'user', 'content' => 'Halo'],
                ['role' => 'assistant', 'content' => 'Halo! Ada yang bisa dibantu?'],
            ],
        ]);

        $response->assertOk()
            ->assertJsonPath('data.reply', 'Saat ini tersedia event Workshop Laravel & AI di Singaraja dengan sisa 40 tiket.')
            ->assertJsonPath('data.context_summary.published_events', 1)
            ->assertJsonPath('data.context_summary.active_categories', 1);

        Http::assertSent(function ($request) {
            $systemText = (string) data_get($request->data(), 'system_instruction.parts.0.text', '');

            return $request->hasHeader('x-goog-api-key', 'fake-test-gemini-key')
                && str_contains($systemText, 'Workshop Laravel & AI')
                && str_contains($systemText, 'Singaraja')
                && str_contains($systemText, 'sisa 40/50')
                && ! str_contains($systemText, 'catur@example.com')
                && ! str_contains($systemText, 'Catur Santoso');
        });
    }
}


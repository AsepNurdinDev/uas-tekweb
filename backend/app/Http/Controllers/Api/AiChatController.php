<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Services\GeminiEventAssistant;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use RuntimeException;

class AiChatController extends Controller
{
    public function __construct(
        private readonly GeminiEventAssistant $assistant,
    ) {}

    public function chat(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'message' => ['required', 'string', 'max:1000'],
            'history' => ['sometimes', 'array', 'max:12'],
            'history.*.role' => ['required_with:history', 'in:user,assistant'],
            'history.*.content' => ['required_with:history', 'string', 'max:2000'],
        ]);

        try {
            $result = $this->assistant->chat(
                $validated['message'],
                $validated['history'] ?? [],
            );

            return response()->json([
                'data' => $result,
            ]);
        } catch (RuntimeException $e) {
            Log::warning('AI chat failed', ['code' => $e->getCode(), 'message' => $e->getMessage()]);

            $status = in_array($e->getCode(), [400, 403, 429, 502, 503], true)
                ? $e->getCode()
                : 500;

            return response()->json([
                'message' => $e->getMessage(),
            ], $status);
        } catch (\Throwable $e) {
            report($e);

            return response()->json([
                'message' => 'Asisten AI sedang mengalami gangguan. Silakan coba lagi beberapa saat lagi.',
            ], 503);
        }
    }
}


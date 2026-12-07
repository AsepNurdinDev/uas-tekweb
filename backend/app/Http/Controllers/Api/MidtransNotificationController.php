<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Services\MidtransPaymentService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Throwable;

class MidtransNotificationController extends Controller
{
    public function __invoke(Request $request, MidtransPaymentService $payments): JsonResponse
    {
        try {
            $payments->handleNotification($request->all());

            return response()->json(['message' => 'Notifikasi pembayaran diproses.']);
        } catch (Throwable $e) {
            report($e);

            return response()->json(['message' => 'Notifikasi pembayaran tidak valid atau gagal diproses.'], 422);
        }
    }
}

<?php

use App\Http\Controllers\Api\AdminController;
use App\Http\Controllers\Api\AiChatController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\CategoryController;
use App\Http\Controllers\Api\EventController;
use App\Http\Controllers\Api\MidtransNotificationController;
use App\Http\Controllers\Api\TicketOrderController;
use Illuminate\Support\Facades\Route;

Route::prefix('v1')->group(function () {
    Route::post('/register', [AuthController::class, 'register']);
    Route::post('/login', [AuthController::class, 'login']);
    Route::post('/payments/midtrans/notification', MidtransNotificationController::class);

    Route::get('/categories', [CategoryController::class, 'index']);
    Route::get('/events', [EventController::class, 'index']);
    Route::get('/events/{event:slug}', [EventController::class, 'show']);
    Route::post('/ai/chat', [AiChatController::class, 'chat'])->middleware('throttle:20,1');

    Route::middleware('auth:sanctum')->group(function () {
        Route::post('/logout', [AuthController::class, 'logout']);
        Route::get('/me', [AuthController::class, 'me']);
        Route::put('/me', [AuthController::class, 'updateProfile']);

        Route::post('/my/events', [EventController::class, 'store']);
        Route::get('/my/events', [EventController::class, 'myEvents']);
        Route::get('/my/events/{event}', [EventController::class, 'myEventShow']);
        Route::put('/my/events/{event}', [EventController::class, 'updateOwn']);
        Route::delete('/my/events/{event}', [EventController::class, 'destroyOwn']);

        Route::post('/events/{event}/orders', [TicketOrderController::class, 'store']);
        Route::get('/my/orders', [TicketOrderController::class, 'myOrders']);
        Route::get('/my/orders/{order}', [TicketOrderController::class, 'showOwn']);
        Route::post('/my/orders/{order}/pay', [TicketOrderController::class, 'payOwn']);
        Route::post('/my/orders/{order}/payment-proof', [TicketOrderController::class, 'uploadProof']);
        Route::post('/my/orders/{order}/cancel', [TicketOrderController::class, 'cancelOwn']);
        Route::get('/my/tickets', [TicketOrderController::class, 'myTickets']);

        Route::prefix('admin')->middleware('role:admin')->group(function () {
            Route::get('/dashboard', [AdminController::class, 'dashboard']);
            Route::get('/event-submissions', [EventController::class, 'submissions']);
            Route::post('/events', [EventController::class, 'adminStore']);
            Route::get('/events', [EventController::class, 'adminIndex']);
            Route::get('/events/{event}', [EventController::class, 'adminShow']);
            Route::put('/events/{event}', [EventController::class, 'adminUpdate']);
            Route::delete('/events/{event}', [EventController::class, 'adminDestroy']);
            Route::post('/events/{event}/approve', [EventController::class, 'approve']);
            Route::post('/events/{event}/reject', [EventController::class, 'reject']);
            Route::post('/events/{event}/ticket-types', [EventController::class, 'addTicketType']);
            Route::put('/ticket-types/{ticketType}', [EventController::class, 'updateTicketType']);
            Route::delete('/ticket-types/{ticketType}', [EventController::class, 'deleteTicketType']);

            Route::get('/categories', [CategoryController::class, 'adminIndex']);
            Route::apiResource('categories', CategoryController::class)->except(['index', 'show']);
            Route::get('/users', [AdminController::class, 'users']);
            Route::patch('/users/{user}/role', [AdminController::class, 'updateUserRole']);
            Route::get('/orders', [TicketOrderController::class, 'adminIndex']);
            Route::get('/orders/{order}', [TicketOrderController::class, 'adminShow']);
            Route::post('/orders/{order}/verify', [TicketOrderController::class, 'verifyPayment']);
            Route::post('/orders/{order}/reject-payment', [TicketOrderController::class, 'rejectPayment']);
        });
    });
});

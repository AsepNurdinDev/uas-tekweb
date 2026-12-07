<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\Api\Admin\UpdateUserRoleRequest;
use App\Models\Event;
use App\Models\Order;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AdminController extends Controller
{
    private const USERS_PER_PAGE = 20;

    public function dashboard(): JsonResponse
    {
        return response()->json([
            'data' => [
                'total_users' => User::where('role', 'user')->count(),
                'total_events' => Event::count(),
                'pending_event_submissions' => Event::where('status', 'pending')->count(),
                'published_events' => Event::where('status', 'approved')
                    ->where('is_published', true)
                    ->count(),
                'total_orders' => Order::count(),
                'pending_payment_orders' => Order::where('status', 'pending_payment')->count(),
                'pending_verification_orders' => Order::where('status', 'pending_verification')->count(),
                'paid_orders' => Order::where('status', 'paid')->count(),
                'paid_revenue' => (int) Order::where('status', 'paid')->sum('total_amount'),
            ],
        ]);
    }

    public function users(Request $request): JsonResponse
    {
        $search = $request->string('search')->trim();
        $role = $request->string('role')->trim();

        $users = User::query()
            ->when($search->isNotEmpty(), function ($query) use ($search) {
                $pattern = '%' . $search->value() . '%';
                $query->where(function ($subQuery) use ($pattern) {
                    $subQuery
                        ->where('name', 'like', $pattern)
                        ->orWhere('email', 'like', $pattern);
                });
            })
            ->when($role->isNotEmpty(), fn ($query) => $query->where('role', $role->value()))
            ->latest()
            ->paginate(self::USERS_PER_PAGE);

        return response()->json($users);
    }

    public function updateUserRole(UpdateUserRoleRequest $request, User $user): JsonResponse
    {
        $newRole = $request->validated('role');

        if ($this->isSelfDemotion($request, $user, $newRole)) {
            return response()->json([
                'message' => 'Admin tidak dapat menurunkan role akun sendiri.',
            ], 422);
        }

        $user->update(['role' => $newRole]);

        return response()->json([
            'message' => 'Role pengguna diperbarui.',
            'user' => $user->fresh(),
        ]);
    }

    private function isSelfDemotion(Request $request, User $targetUser, string $newRole): bool
    {
        return $targetUser->is($request->user()) && $newRole !== 'admin';
    }
}
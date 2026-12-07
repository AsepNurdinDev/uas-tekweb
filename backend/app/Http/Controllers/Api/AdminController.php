<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Event;
use App\Models\Order;
use App\Models\User;
use Illuminate\Http\Request;

class AdminController extends Controller
{
    public function dashboard()
    {
        return response()->json(['data' => ['total_users' => User::where('role', 'user')->count(), 'total_events' => Event::count(), 'pending_event_submissions' => Event::where('status', 'pending')->count(), 'published_events' => Event::where('status', 'approved')->where('is_published', true)->count(), 'total_orders' => Order::count(), 'pending_payment_orders' => Order::where('status', 'pending_payment')->count(), 'pending_verification_orders' => Order::where('status', 'pending_verification')->count(), 'paid_orders' => Order::where('status', 'paid')->count(), 'paid_revenue' => (int) Order::where('status', 'paid')->sum('total_amount')]]);
    }

    public function users(Request $r)
    {
        $q = User::query()->when($r->filled('search'), fn($q) => $q->where(fn($x) => $x->where('name', 'like', '%' . $r->search . '%')->orWhere('email', 'like', '%' . $r->search . '%')))->when($r->filled('role'), fn($q) => $q->where('role', $r->role))->latest();

        return response()->json($q->paginate(20));
    }

    public function updateUserRole(Request $r, User $user)
    {
        $d = $r->validate(['role' => 'required|in:user,admin']);
        if ($user->id === $r->user()->id && $d['role'] !== 'admin') {
            return response()->json(['message' => 'Admin tidak dapat menurunkan role akun sendiri.'], 422);
        }
        $user->update(['role' => $d['role']]);

        return response()->json(['message' => 'Role pengguna diperbarui.', 'user' => $user]);
    }
}

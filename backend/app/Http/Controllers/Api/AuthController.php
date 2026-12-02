<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;

class AuthController extends Controller
{
    public function register(Request $r)
    {
        $data = $r->validate(['name' => 'required|string|max:120', 'email' => 'required|email:rfc,dns|unique:users,email', 'password' => 'required|string|min:8|confirmed']);
        $u = User::create([...$data, 'password' => Hash::make($data['password']), 'role' => 'user']);

        return response()->json(['message' => 'Registrasi berhasil.', 'user' => $u, 'token' => $u->createToken('api')->plainTextToken], 201);
    }

    public function login(Request $r)
    {
        $d = $r->validate(['email' => 'required|email', 'password' => 'required|string']);
        $u = User::where('email', $d['email'])->first();
        if (! $u || ! Hash::check($d['password'], $u->password)) {
            throw ValidationException::withMessages(['email' => ['Email atau password tidak sesuai.']]);
        } if (isset($u->is_active) && ! $u->is_active) {
            return response()->json(['message' => 'Akun dinonaktifkan.'], 403);
        } $u->tokens()->delete();

        return response()->json(['message' => 'Login berhasil.', 'user' => $u, 'token' => $u->createToken('api')->plainTextToken]);
    }

    public function logout(Request $r)
    {
        $r->user()->currentAccessToken()?->delete();

        return response()->json(['message' => 'Logout berhasil.']);
    }

    public function me(Request $r)
    {
        return response()->json(['user' => $r->user()]);
    }

    public function updateProfile(Request $r)
    {
        $d = $r->validate(['name' => 'sometimes|required|string|max:120', 'email' => 'sometimes|required|email|unique:users,email,'.$r->user()->id]);
        $r->user()->update($d);

        return response()->json(['message' => 'Profil diperbarui.', 'user' => $r->user()->fresh()]);
    }
}

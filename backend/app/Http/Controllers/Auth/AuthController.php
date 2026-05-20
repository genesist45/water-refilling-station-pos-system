<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;

class AuthController extends Controller
{
    public function login(Request $request)
    {
        $request->validate([
            'username' => 'required|string',
            'password' => 'required|string',
            'device_name' => 'required|string',
        ]);

        $user = User::where('username', $request->username)->first();

        if (!$user || !Hash::check($request->password, $user->password)) {
            throw ValidationException::withMessages([
                'username' => ['The provided credentials are incorrect.'],
            ]);
        }

        if (!$user->isActive) {
            throw ValidationException::withMessages([
                'username' => ['This account has been disabled.'],
            ]);
        }

        // Create token with abilities based on role
        if ($user->role === 'admin') {
            $token = $user->createToken($request->device_name, ['admin', 'staff'])->plainTextToken;
        } else {
            $token = $user->createToken($request->device_name, ['staff'])->plainTextToken;
        }

        return response()->json([
            'token' => $token,
            'user' => [
                'id' => $user->id,
                'fname' => $user->fname,
                'lname' => $user->lname,
                'username' => $user->username,
                'role' => $user->role,
            ]
        ]);
    }

    public function register(Request $request)

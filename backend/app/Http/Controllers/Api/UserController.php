<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Models\Booking;
use App\Models\BookingLog;
use Illuminate\Database\QueryException;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\Password;

class UserController extends Controller
{
    private const ROLES = ['Admin', 'Petugas', 'Mahasiswa', 'Dosen'];

    public function index()
    {
        $users = User::with('roles')->orderBy('created_at', 'desc')->get();
        return response()->json($users);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'email' => 'required|email|unique:users,email',
            'password' => ['required', 'string', Password::min(8)->mixedCase()->numbers()->symbols()],
            'role' => ['required', 'string', Rule::in(self::ROLES)],
            'identity_number' => 'nullable|string|max:50|unique:users,identity_number',
            'phone_number' => 'nullable|string|max:20',
            'birth_date' => 'nullable|before:today',
        ]);

        // Transaksi: kalau assignRole gagal, user tidak tertinggal tanpa role.
        $user = DB::transaction(function () use ($validated) {
            $user = User::create([
                'name' => $validated['name'],
                'email' => $validated['email'],
                'password' => Hash::make($validated['password']),
                'identity_number' => $validated['identity_number'] ?? null,
                'phone_number' => $validated['phone_number'] ?? null,
                'birth_date' => $validated['birth_date'] ?? null,
            ]);

            $user->assignRole($validated['role']);

            return $user;
        });

        return response()->json([
            'message' => 'Pengguna berhasil ditambahkan',
            'user' => $user->load('roles'),
        ], 201);
    }

    // Satu-satunya jalur mengubah identitas krusial
    public function update(Request $request, $id)
    {
        $user = User::findOrFail($id);

        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'email' => ['required', 'email', Rule::unique('users', 'email')->ignore($user->id)],
            'identity_number' => [
                'nullable',
                'string',
                'max:50',
                Rule::unique('users', 'identity_number')->ignore($user->id),
            ],
            'phone_number' => 'nullable|string|max:20',
            'birth_date' => 'nullable|before:today',
        ]);

        $user->update($validated);

        return response()->json([
            'message' => 'Data pengguna berhasil diperbarui',
            'user' => $user->load('roles'),
        ]);
    }

    public function updateRole(Request $request, $id)
    {
        $request->validate([
            'role' => ['required', 'string', Rule::in(self::ROLES)],
        ]);

        $user = User::findOrFail($id);

        if ($user->id === Auth::id()) {
            return response()->json(['message' => 'Anda tidak bisa mengubah role Anda sendiri'], 403);
        }

        $user->syncRoles($request->role);

        return response()->json(['message' => 'Role berhasil diperbarui']);
    }

    public function destroy($id)
    {
        $user = User::findOrFail($id);

        if ($user->id === Auth::id()) {
            return response()->json(['message' => 'Anda tidak bisa menghapus akun Anda sendiri'], 403);
        }

        if (
            Booking::where('user_id', $user->id)->exists()
            || BookingLog::where('user_id', $user->id)->exists()
        ) {
            return response()->json([
                'message' => 'Pengguna tidak dapat dihapus karena masih memiliki riwayat reservasi.',
            ], 409);
        }

        try {
            $user->delete();
        } catch (QueryException $e) {
            if (str_starts_with((string) $e->getCode(), '23')) {
                return response()->json([
                    'message' => 'Pengguna tidak dapat dihapus karena masih memiliki data terkait, misalnya riwayat reservasi.',
                ], 409);
            }
            throw $e;
        }

        $user->tokens()->delete();

        return response()->json(['message' => 'Pengguna berhasil dihapus']);
    }
}

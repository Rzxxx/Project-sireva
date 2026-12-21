<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Facility;
use App\Models\User;
use App\Models\Booking;
use Illuminate\Http\Request;

class DashboardController extends Controller
{
    public function getStats(Request $request)
    {
        $user = $request->user();

        $activeFacilities = Facility::where('is_active', true)->count();

        if ($user->hasAnyRole(['Admin', 'Petugas'])) {
            return response()->json([
                'active_facilities' => $activeFacilities,
                'inactive_facilities' => Facility::where('is_active', false)->count(),
                'total_users'       => $user->hasRole('Admin') ? User::count() : null,
                'active_bookings'   => Booking::where('status', 'approved')->count(),
                'pending_bookings'  => Booking::where('status', 'pending')->count(),
            ]);
        }

        return response()->json([
            'active_facilities' => $activeFacilities,
            'inactive_facilities' => Facility::where('is_active', false)->count(),
            'active_bookings'   => Booking::where('user_id', $user->id)
                ->where('status', 'approved')
                ->count(),
            'pending_bookings'  => Booking::where('user_id', $user->id)
                ->where('status', 'pending')
                ->count(),
        ]);
    }
}

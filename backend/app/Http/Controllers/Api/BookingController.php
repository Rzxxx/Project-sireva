<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Booking;
use App\Models\Facility;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class BookingController extends Controller
{
    public function store(Request $request)
    {
        $validated = $request->validate([
            'facility_id' => ['required', Rule::exists('facilities', 'id')->where('is_active', true)],
            'start_time' => 'required|date|after:now',
            'end_time' => 'required|date|after:start_time',
            'participants' => 'required|integer|min:10',
            'purpose' => 'required|string|max:1000',
        ], [
            'facility_id.exists' => 'Fasilitas tidak tersedia atau sedang dinonaktifkan.',
            'facility_id.required'  => 'Fasilitas wajib dipilih.',
            'start_time.after'      => 'Tanggal mulai peminjaman tidak boleh di masa lalu.',
            'end_time.after'        => 'Jam selesai harus lebih akhir dari jam mulai.',
            'participants.min'      => 'Jumlah peserta minimal 10 orang.',
            'purpose.required'      => 'Alasan peminjaman wajib diisi.',
        ]);

        $start = Carbon::parse($validated['start_time'])
            ->timezone(config('app.timezone'))->format('Y-m-d H:i:s');
        $end = Carbon::parse($validated['end_time'])
            ->timezone(config('app.timezone'))->format('Y-m-d H:i:s');

        // Argumen ke-2 = coba ulang sampai 3x bila terjadi deadlock.
        $booking = DB::transaction(function () use ($validated, $start, $end) {
            // Kunci baris fasilitas: pengecekan bentrok untuk fasilitas yang sama
            // berjalan satu per satu, jadi dua request bersamaan tidak lolos bersama.
            Facility::whereKey($validated['facility_id'])->lockForUpdate()->first();

            // Interval [start, end): booking yang berakhir tepat saat booking lain
            // mulai tidak dianggap bentrok.
            $isOverlap = Booking::where('facility_id', $validated['facility_id'])
                ->whereIn('status', ['pending', 'approved'])
                ->where('start_time', '<', $end)
                ->where('end_time', '>', $start)
                ->exists();

            if ($isOverlap) {
                throw ValidationException::withMessages([
                    'start_time' => 'Slot waktu sudah terisi. Silakan pilih jam lain.',
                ]);
            }

            $booking = Booking::create([
                'user_id' => Auth::id(),
                'facility_id' => $validated['facility_id'],
                'start_time' => $start,
                'end_time' => $end,
                'participants' => $validated['participants'],
                'purpose' => $validated['purpose'],
                'status' => 'pending',
            ]);

            $booking->logs()->create([
                'user_id' => Auth::id(),
                'action' => 'created',
                'old_status' => null,
                'new_status' => 'pending',
                'notes' => 'Pengajuan peminjaman dibuat',
            ]);

            return $booking;
        }, 3);

        return response()->json(['message' => 'Pengajuan peminjaman berhasil', 'data' => $booking], 201);
    }

    public function myBookings()
    {
        // logs.user dibatasi ke id & nama: pemroses booking (Petugas/Admin) tidak
        // perlu membocorkan email, telepon, tanggal lahir, atau NIK ke pemohon.
        $bookings = Booking::with([
            'facility',
            'logs.user:id,name',
            'logs.user.roles:id,name',
        ])
            ->where('user_id', Auth::id())
            ->orderBy('created_at', 'desc')
            ->get();

        return response()->json($bookings);
    }

    public function pendingBookings()
    {
        $bookings = Booking::with([
            'user:id,name,email,phone_number,identity_number',
            'user.roles:id,name',
            'facility',
        ])
            ->where('status', 'pending')
            ->orderBy('created_at', 'asc')
            ->get();

        return response()->json($bookings);
    }

    public function monitoringBookings()
    {
        $bookings = Booking::with([
            'user:id,name,email,phone_number,identity_number',
            'user.roles:id,name',
            'facility',
            'logs.user:id,name',
            'logs.user.roles:id,name',
        ])
            ->whereIn('status', ['approved', 'completed', 'rejected', 'cancelled'])
            ->orderBy('start_time', 'desc')
            ->get();

        return response()->json($bookings);
    }

    public function processBooking(Request $request, $id)
    {
        $request->validate([
            'action' => 'required|in:approve,reject',
            'rejection_reason' => 'required_if:action,reject|string|nullable|max:1000',
            'approval_message' => 'nullable|string|max:1000',
        ], [
            'rejection_reason.required_if' => 'Alasan penolakan wajib diisi.',
        ]);

        $isApprove = $request->action === 'approve';

        DB::transaction(function () use ($request, $id, $isApprove) {
            // Dikunci agar dua petugas tidak memproses booking yang sama bersamaan.
            $booking = Booking::with('facility')->lockForUpdate()->findOrFail($id);

            if ($booking->status !== 'pending') {
                throw ValidationException::withMessages([
                    'status' => 'Hanya pengajuan berstatus pending yang bisa diproses',
                ]);
            }

            if ($isApprove && ! $booking->facility?->is_active) {
                throw ValidationException::withMessages([
                    'status' => 'Fasilitas ini baru saja dinonaktifkan oleh Admin. Silakan tolak pengajuan dengan alasan yang sesuai.',
                ]);
            }

            $newStatus = $isApprove ? 'approved' : 'rejected';

            $booking->update(
                $isApprove
                    ? ['status' => $newStatus]
                    : ['status' => $newStatus, 'rejection_reason' => $request->rejection_reason]
            );

            $booking->logs()->create([
                'user_id' => Auth::id(),
                'action' => $newStatus,
                'old_status' => 'pending',
                'new_status' => $newStatus,
                'notes' => $isApprove ? $request->approval_message : $request->rejection_reason,
            ]);
        });

        return response()->json([
            'message' => $isApprove ? 'Peminjaman berhasil disetujui' : 'Peminjaman telah ditolak',
        ]);
    }

    public function cancel(Request $request, $id)
    {
        $request->validate([
            'reason' => 'required|string|max:1000',
        ], [
            'reason.required' => 'Alasan pembatalan wajib diisi.',
        ]);

        /** @var \App\Models\User $user */
        $user = Auth::user();

        DB::transaction(function () use ($request, $id, $user) {
            $booking = Booking::lockForUpdate()->findOrFail($id);

            if ((int) $booking->user_id !== (int) $user->id && ! $user->hasRole('Admin')) {
                abort(403, 'Anda tidak berhak membatalkan peminjaman ini.');
            }

            if (! in_array($booking->status, ['pending', 'approved'])) {
                throw ValidationException::withMessages([
                    'status' => 'Peminjaman ini tidak dapat dibatalkan lagi.',
                ]);
            }

            $oldStatus = $booking->status;
            $booking->update(['status' => 'cancelled']);

            $booking->logs()->create([
                'user_id' => $user->id,
                'action' => 'cancelled',
                'old_status' => $oldStatus,
                'new_status' => 'cancelled',
                'notes' => $request->reason,
            ]);
        });

        return response()->json(['message' => 'Peminjaman berhasil dibatalkan']);
    }

    public function complete(Request $request, $id)
    {
        $request->validate([
            'completion_message' => 'nullable|string|max:1000',
        ]);

        /** @var \App\Models\User $user */
        $user = Auth::user();

        DB::transaction(function () use ($request, $id, $user) {
            $booking = Booking::lockForUpdate()->findOrFail($id);

            $isOwner = (int) $booking->user_id === (int) $user->id;
            $isStaff = $user->hasAnyRole(['Admin', 'Petugas']);

            if (! $isOwner && ! $isStaff) {
                abort(403, 'Anda tidak berhak menyelesaikan peminjaman ini.');
            }

            if ($booking->status !== 'approved') {
                throw ValidationException::withMessages([
                    'status' => 'Hanya peminjaman yang disetujui yang dapat diselesaikan.',
                ]);
            }

            // Pemilik diperbolehkan menyelesaikan setelah jadwal peminjaman dimulai.
            if ($isOwner && Carbon::now()->lt($booking->start_time)) {
                $jadwalMulai = Carbon::parse($booking->start_time)
                    ->timezone(config('app.timezone'))
                    ->format('d/m/Y \p\u\k\u\l H:i');

                throw ValidationException::withMessages([
                    'status' => "Peminjaman belum dapat diselesaikan sebelum jadwal dimulai ({$jadwalMulai}).",
                ]);
            }

            // Diselesaikan oleh Admin atau Petugas dalam kondisi tertentu
            if (! $isOwner && Carbon::now()->lt($booking->end_time)) {
                throw ValidationException::withMessages([
                    'status' => 'Peminjaman hanya dapat ditandai selesai oleh Admin/Petugas setelah jam peminjaman berakhir.',
                ]);
            }

            $booking->update(['status' => 'completed']);

            $roleLabel = $user->roles->first()?->name ?? 'Petugas/Admin';
            $defaultNote = $isOwner
                ? 'Peminjaman diselesaikan oleh pengguna.'
                : "Peminjaman ditandai selesai oleh {$roleLabel}.";

            $booking->logs()->create([
                'user_id' => $user->id,
                'action' => 'completed',
                'old_status' => 'approved',
                'new_status' => 'completed',
                'notes' => trim((string) $request->completion_message) !== ''
                    ? $request->completion_message
                    : $defaultNote,
            ]);
        });

        return response()->json(['message' => 'Peminjaman berhasil diselesaikan']);
    }
}

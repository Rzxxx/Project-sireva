<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Facility;
use App\Models\Booking;
use Illuminate\Database\QueryException;
use Illuminate\Http\Request;

class FacilityController extends Controller
{
    private function rules(): array
    {
        return [
            'name' => 'required|string|max:255',
            'type' => 'required|string|max:255',
            'description' => 'nullable|string',
            'is_active' => 'boolean',
        ];
    }

    public function index()
    {
        $facilities = Facility::orderBy('created_at', 'desc')->get();
        return response()->json($facilities);
    }

    public function store(Request $request)
    {
        $validated = $request->validate($this->rules());

        $facility = Facility::create($validated);

        return response()->json([
            'message' => 'Fasilitas berhasil ditambahkan',
            'data' => $facility,
        ], 201);
    }

    public function update(Request $request, $id)
    {
        $facility = Facility::findOrFail($id);

        $validated = $request->validate($this->rules());

        $facility->update($validated);

        return response()->json([
            'message' => 'Fasilitas berhasil diperbarui',
            'data' => $facility,
        ], 200);
    }

    public function destroy($id)
    {
        $facility = Facility::findOrFail($id);

        if (Booking::where('facility_id', $facility->id)->exists()) {
            return response()->json([
                'message' => 'Fasilitas tidak dapat dihapus karena sudah memiliki riwayat reservasi. Nonaktifkan saja agar tidak bisa dipesan lagi.',
            ], 409);
        }

        try {
            $facility->delete();
        } catch (QueryException $e) {
            if (str_starts_with((string) $e->getCode(), '23')) {
                return response()->json([
                    'message' => 'Fasilitas tidak dapat dihapus karena sudah memiliki riwayat reservasi. Nonaktifkan saja agar tidak bisa dipesan lagi.',
                ], 409);
            }
            throw $e;
        }

        return response()->json(['message' => 'Fasilitas berhasil dihapus']);
    }
}

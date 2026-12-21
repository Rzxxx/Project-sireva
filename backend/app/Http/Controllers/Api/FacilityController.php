<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Facility;
use App\Models\Booking;
use Illuminate\Database\QueryException;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

class FacilityController extends Controller
{
    private function rules(): array
    {
        return [
            'name' => 'required|string|max:255',
            'type' => 'required|string|max:255',
            'description' => 'nullable|string',
            'image' => 'nullable|image|mimes:jpg,jpeg,png,webp|max:2048',
            'is_active' => 'boolean',
            'remove_image' => 'nullable|boolean',
        ];
    }

    private function normalizeBooleans(Request $request): void
    {
        foreach (['is_active', 'remove_image'] as $field) {
            if ($request->has($field) && is_string($request->input($field))) {
                $parsed = filter_var($request->input($field), FILTER_VALIDATE_BOOLEAN, FILTER_NULL_ON_FAILURE);
                if ($parsed !== null) {
                    $request->merge([$field => $parsed]);
                }
            }
        }
    }

    public function index()
    {
        $facilities = Facility::orderBy('created_at', 'desc')->get();
        return response()->json($facilities);
    }

    public function store(Request $request)
    {
        $this->normalizeBooleans($request);
        $validated = $request->validate($this->rules());
        unset($validated['remove_image']);

        if ($request->hasFile('image')) {
            $validated['image'] = $request->file('image')->store('facilities', 'public');
        }

        $facility = Facility::create($validated);

        return response()->json([
            'message' => 'Fasilitas berhasil ditambahkan',
            'data' => $facility,
        ], 201);
    }

    public function update(Request $request, $id)
    {
        $facility = Facility::findOrFail($id);

        $this->normalizeBooleans($request);
        $validated = $request->validate($this->rules());
        $removeImage = ! empty($validated['remove_image']);
        unset($validated['remove_image']);

        if ($request->hasFile('image')) {
            if ($facility->image && Storage::disk('public')->exists($facility->image)) {
                Storage::disk('public')->delete($facility->image);
            }
            $validated['image'] = $request->file('image')->store('facilities', 'public');
        } elseif ($removeImage) {
            if ($facility->image && Storage::disk('public')->exists($facility->image)) {
                Storage::disk('public')->delete($facility->image);
            }
            $validated['image'] = null;
        }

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

        $imagePath = $facility->image;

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

        if ($imagePath && Storage::disk('public')->exists($imagePath)) {
            Storage::disk('public')->delete($imagePath);
        }

        return response()->json(['message' => 'Fasilitas berhasil dihapus']);
    }
}

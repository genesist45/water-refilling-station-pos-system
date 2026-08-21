<?php

namespace App\Http\Controllers;

use App\Models\SystemSetting;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

class SystemSettingController extends Controller
{
    public function show()
    {
        $setting = SystemSetting::first();

        return response()->json([
            'system_name' => $setting?->system_name ?? 'Aqua Springs',
            'logo_url' => $setting?->logo_url,
        ]);
    }

    public function update(Request $request)
    {
        if ($request->has('remove_logo') && is_string($request->input('remove_logo'))) {
            $normalized = strtolower(trim($request->input('remove_logo')));
            if ($normalized === 'true') {
                $request->merge(['remove_logo' => true]);
            } elseif ($normalized === 'false') {
                $request->merge(['remove_logo' => false]);
            }
        }

        $validated = $request->validate([
            'system_name' => 'required|string|max:100',
            'logo' => 'nullable|file|mimes:png,jpg,jpeg,webp,svg|max:2048',
            'remove_logo' => 'nullable|boolean',
        ]);

        $setting = SystemSetting::first() ?? new SystemSetting();
        $setting->system_name = $validated['system_name'];

        $oldLogoPath = $setting->logo_path;

        if ($request->hasFile('logo')) {
            $newPath = $request->file('logo')->store('logos', 'public');
            $setting->logo_path = $newPath;

            if ($oldLogoPath && Storage::disk('public')->exists($oldLogoPath)) {
                Storage::disk('public')->delete($oldLogoPath);
            }
        } elseif ($request->boolean('remove_logo')) {
            if ($oldLogoPath && Storage::disk('public')->exists($oldLogoPath)) {
                Storage::disk('public')->delete($oldLogoPath);
            }
            $setting->logo_path = null;
        }

        $setting->save();

        return response()->json([
            'system_name' => $setting->system_name,
            'logo_url' => $setting->logo_url,
        ]);
    }
}

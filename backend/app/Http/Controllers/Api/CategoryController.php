<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Category;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class CategoryController extends Controller
{
    public function index()
    {
        return response()->json(['data' => Category::where('is_active', true)->orderBy('name')->get()]);
    }

    public function adminIndex()
    {
        return response()->json(['data' => Category::orderBy('name')->get()]);
    }

    public function store(Request $r)
    {
        $d = $r->validate(['name' => 'required|string|max:100|unique:categories,name', 'description' => 'nullable|string', 'is_active' => 'sometimes|boolean']);
        $d['slug'] = Str::slug($d['name']);
        $c = Category::create($d);

        return response()->json(['message' => 'Kategori dibuat.', 'data' => $c], 201);
    }

    public function show(Category $category)
    {
        return response()->json(['data' => $category]);
    }

    public function update(Request $r, Category $category)
    {
        $d = $r->validate(['name' => 'sometimes|required|string|max:100|unique:categories,name,'.$category->id, 'description' => 'nullable|string', 'is_active' => 'sometimes|boolean']);
        if (isset($d['name'])) {
            $d['slug'] = Str::slug($d['name']);
        }$category->update($d);

        return response()->json(['message' => 'Kategori diperbarui.', 'data' => $category]);
    }

    public function destroy(Category $category)
    {
        if ($category->events()->exists()) {
            return response()->json(['message' => 'Kategori masih digunakan event.'], 422);
        }$category->delete();

        return response()->json(['message' => 'Kategori dihapus.']);
    }
}

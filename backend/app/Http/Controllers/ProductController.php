<?php

namespace App\Http\Controllers;

use App\Models\Product;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class ProductController extends Controller
{

    public function index() {
        try {
            $products = Product::with(['user', 'category'])->where('isActive', 1)->get();

            return response()->json($products);
        } catch (\Illuminate\Validation\ValidationException $e) {
            throw $e;
        } catch (\Exception $e) {
            \Log::error($e);
            return response()->json([
                'error' => $e,
                'status' => 'error',
                'message' => 'Error fetching products'
            ]);
        }
    } 

    public function store(Request $request)
    {
        $validated = $request->validate([
            'name' => 'required|string',
            'price' => 'required|numeric',
            'category_id' => 'required|exists:categories,id',
            'stock_quantity' => 'nullable|integer',
        ]);

        $track_stock = $validated['category_id'] == 1 ? false : true;

        try {
            $product = Product::where('name', $validated['name'])
                ->where('category_id', $validated['category_id'])
                ->first();

            if ($product && !$product->isActive) {
                // Re-enable and update the existing product
                $product->update([
                    'price' => $validated['price'],
                    'stock_quantity' => $validated['stock_quantity'] ?? 0,
                    'category_id' => $validated['category_id'],
                    'track_stock' => $track_stock,
                    'user_id' => auth()->id(),
                    'isActive' => true
                ]);

                return response()->json([
                    'status' => 'success',
                    'message' => 'Product added successfully',
                    'product' => $product
                ]);
            }

            if ($product && $product->isActive) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Product with the same name already exists.'
                ], 409);
            }

            // No existing product, so create a new one
            $newProduct = Product::create([
                'name' => $validated['name'],
                'price' => $validated['price'],
                'stock_quantity' => $validated['stock_quantity'] ?? 0,
                'category_id' => $validated['category_id'],
                'track_stock' => $track_stock,
                'user_id' => auth()->id(),
                'isActive' => true
            ]);

            return response()->json([
                'status' => 'success',
                'message' => 'Product added successfully',
                'product' => $newProduct
            ]);

        } catch (\Illuminate\Validation\ValidationException $e) {
            throw $e;
        } catch (\Exception $e) {
            \Log::error('Error storing product: ' . $e->getMessage());

            return response()->json([
                'status' => 'error',
                'message' => 'Failed adding product',
                'error' => $e->getMessage()
            ], 500);
        }
    }


   public function updateDetails(Request $request, $id)
    {
        try {
            $validated = $request->validate([

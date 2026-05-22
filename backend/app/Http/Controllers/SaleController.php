<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use App\Models\Sale;
use App\Models\Product;
use App\Models\Customer;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Validation\ValidationException;

class SaleController extends Controller
{
  public function index(Request $request)
  {
        $pageSize = $request->query('pageSize', 10);
        $startDate = $request->query('start_date');
        $endDate = $request->query('end_date');

        // Validate date range
        if ($startDate && $endDate && $endDate < $startDate) {
            return response()->json([
                'status' => 'error',
                'message' => 'The end date cannot be earlier than the start date.'
            ], 422);
        }

        $query = Sale::with([
            'user:id,fname,lname,role',
            'customer:id,name',
            'saleProducts.product:id,name,price'
        ]);

        // Apply date filtering
        if ($startDate) {
            $query->whereDate('created_at', '>=', $startDate);
        }

        if ($endDate) {
            $query->whereDate('created_at', '<=', $endDate);
        }

        // Clone the query to calculate total sales amount
        $totalSalesAmount = (clone $query)->get()->sum(function ($sale) {
            return ($sale->subtotal + $sale->additional_fee) - $sale->discount;
        });

        // Paginate the sales
        $sales = $query->orderBy('created_at', 'desc')->paginate($pageSize);

        return response()->json([
            'status' => 'success',
            'total_sales_amount' => round($totalSalesAmount, 2),
            'data' => $sales
        ]);
    }


    public function show($id)
    {
        $sale = Sale::with([
            'user:id,fname,lname,role',
            'customer:id,name',
            'saleProducts.product:id,name,price'
        ])->findOrFail($id);

        return response()->json([
            'status' => 'success',
            'data' => $sale
        ]);
    }

   public function store(Request $request)
    {
        $validated = $request->validate([
            'customer_name' => 'nullable|string|max:50',
            'products' => 'required|array|min:1',
            'products.*.product_id' => 'required|exists:products,id',
            'products.*.quantity' => 'required|integer|min:1',
            'products.*.price' => 'required|numeric|min:0',
            'subtotal' => 'required|numeric|min:0',
            'discount' => 'nullable|numeric|min:0',
            'discount_type' => 'nullable|in:percentage,fixed',
            'additional_fee' => 'nullable|numeric|min:0',
            'amount_paid' => 'required|numeric|min:0',
        ]);

        DB::beginTransaction();

        try {
            $rawTotal = $validated['subtotal'];
            $discount = $validated['discount'] ?? 0;
            $discountType = $validated['discount_type'] ?? 'fixed';
            $additionalFee = $validated['additional_fee'] ?? 0;

            // Convert discount if type is percentage
            if ($discountType === 'percentage') {
                $discount = ($discount / 100) * $rawTotal;
            }

            $finalTotal = $rawTotal - $discount + $additionalFee;
            $change = $validated['amount_paid'] - $finalTotal;

            // Validate that amount paid is sufficient
            if ($validated['amount_paid'] < $finalTotal) {
                throw ValidationException::withMessages([
                    'amount_paid' => ["Insufficient payment. Required: {$finalTotal}, Paid: {$validated['amount_paid']}"],
                ]);
            }

            // Always insert or fetch customer, even for walk-in
           $originalName = trim($validated['customer_name'] ?? 'walk-in');

            // Try to find customer case-insensitively
            $customer = Customer::whereRaw('LOWER(name) = ?', [strtolower($originalName)])->first();

            // If not found, create a new one using the original case
            if (!$customer) {
                $customer = Customer::create(['name' => $originalName]);
            }


            $now = now();

            // Prepare sale data
            $saleData = [
                'user_id' => auth()->id(),
                'customer_id' => $customer->id,
                'subtotal' => $rawTotal,
                'discount' => $discount,
                'additional_fee' => $additionalFee,
                'amount_paid' => $validated['amount_paid'],
                'created_at' => $now,
            ];

            // Log sale data for debugging
            Log::info('Creating sale with data:', $saleData);

            // Create sale record
            $sale = Sale::create($saleData);

            // Process each product
            foreach ($validated['products'] as $item) {
                $product = Product::findOrFail($item['product_id']);
                $quantity = $item['quantity'];

                // Only track stock if track_stock is true
                if ($product->track_stock) {
                    // Check stock availability
                    if ($product->stock_quantity < $quantity) {
                        throw ValidationException::withMessages([
                            'products' => ["Insufficient stock for {$product->name}. Available: {$product->stock_quantity}, Required: {$quantity}"],
                        ]);
                    }

                    // Update product stock
                    $product->decrement('stock_quantity', $quantity);
                }


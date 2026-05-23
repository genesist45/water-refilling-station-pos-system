<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Carbon\Carbon;
use Illuminate\Support\Facades\Log;

class DashboardController extends Controller
{
    public function getSummary(Request $request)
    {
        $range = $request->query('range');

        // Default to last year if range is not valid
        $startDate = match ($range) {
            'last_year' => now()->subYear(),
            'last_month' => now()->subMonth(),
            'last_week' => now()->subWeek(),
            'last_day' => now()->subDay(),
            default => now()->subYear(),
        };

        try {
            $totalSales = DB::table('sales')
                ->where('created_at', '>=', $startDate)
                ->sum(DB::raw('subtotal - discount'));

            $salesCount = DB::table('sales')
                ->where('created_at', '>=', $startDate)
                ->count();

            $totalExpenses = DB::table('expenses')
                ->where('created_at', '>=', $startDate)
                ->sum('amount');

            return response()->json([
                'status' => 'success',
                'data' => [
                    'total_sales' => round($totalSales, 2),
                    'total_expenses' => round($totalExpenses, 2),
                    'net_profit' => round($totalSales - $totalExpenses, 2),
                    'sales_count' => $salesCount,
                ]
            ]);
        } catch (\Exception $e) {
            Log::error('Summary fetch failed: ' . $e->getMessage());
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to fetch summary',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    public function getGraphData(Request $request)
    {
        $range = $request->query('range', 'last_month');

        // Define time periods and grouping based on range
        $timePeriod = match ($range) {
            'last_year' => [
                'startDate' => now()->subYear(),
                'mysql_format' => '%Y-%m', // Group by month for year view
                'pgsql_format' => 'YYYY-MM',
                'interval' => '1 month',
                'label' => 'month'
            ],
            'last_month' => [
                'startDate' => now()->subMonth(),
                'mysql_format' => '%Y-%m-%d', // Group by day for month view
                'pgsql_format' => 'YYYY-MM-DD',
                'interval' => '1 day',
                'label' => 'day'
            ],
            'last_week' => [
                'startDate' => now()->subWeek(),
                'mysql_format' => '%Y-%m-%d', // Group by day for week view
                'pgsql_format' => 'YYYY-MM-DD',
                'interval' => '1 day',
                'label' => 'day'
            ],
            'last_day' => [
                'startDate' => now()->subDay(),
                'mysql_format' => '%Y-%m-%d %H:00', // Group by hour for day view
                'pgsql_format' => 'YYYY-MM-DD HH24:00',
                'interval' => '1 hour',
                'label' => 'hour'
            ],
            default => [
                'startDate' => now()->subMonth(),
                'mysql_format' => '%Y-%m-%d',
                'pgsql_format' => 'YYYY-MM-DD',
                'interval' => '1 day',
                'label' => 'day'

<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class ProfitController extends Controller
{
    public function getMonthlyReport(Request $request)
    {
        try {
            $perPage = $request->query('pageSize', 12); 
            $page = (int) $request->query('page', 1);

            $year = (int) $request->query('year', date('Y'));

            // Build all 12 months of the given year
            $allMonths = collect();
            for ($month = 1; $month <= 12; $month++) {
                $allMonths->push(sprintf('%d-%02d', $year, $month));
            }

            $driver = DB::getDriverName();
            $monthExpr = $driver === 'pgsql'
                ? "TO_CHAR(created_at, 'YYYY-MM')"
                : "DATE_FORMAT(created_at, '%Y-%m')";

            // Fetch sales grouped by month
            $sales = DB::table('sales')
                ->selectRaw("{$monthExpr} as month, SUM(subtotal - discount) as total_sales")
                ->whereYear('created_at', '=', $year)
                ->groupBy(DB::raw($monthExpr))
                ->get()
                ->keyBy('month');

            // Fetch expenses grouped by month
            $expenses = DB::table('expenses')
                ->selectRaw("{$monthExpr} as month, SUM(amount) as total_expenses")
                ->whereYear('created_at', '=', $year)
                ->groupBy(DB::raw($monthExpr))
                ->get()
                ->keyBy('month');

            // Merge sales and expenses with all months

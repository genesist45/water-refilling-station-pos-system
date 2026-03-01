# Water Refilling Station POS System

A full-stack Point of Sale (POS), inventory, expense, and profit management web application built for water refilling stations. Structured as a monorepo with a **React + Vite + Tailwind CSS** `/frontend` and a **Laravel 10 + Sanctum** REST API `/backend`.

---

## Key Features

- **Admin Dashboard & Analytics**: Real-time KPI summary cards (Total Transactions, Total Sales, Total Expenses, Net Profit) paired with a responsive **Sales vs. Expenses** ApexCharts bar chart across `Last Day`, `Last Week`, `Last Month`, and `Last Year` ranges.
- **Inventory & Low-Stock Alerts**: Manage refill services (untracked stock) and physical items/containers (tracked stock), perform stock-in/stock-out adjustments with negative-stock prevention, configure a low-stock threshold, and receive real-time low-stock alerts.
- **POS Transaction Terminal & Printable Receipt**: Searchable and category-filterable product catalog, cart quantity controls, Walk-in and named customer support, fixed or percentage discounts, automatic stock deduction on tracked items, change calculation, and printable receipts.
- **Sales History**: Server-side paginated sales ledger with date-range filtering, itemized receipt detail modal, and total sales summary.
- **Expenses Tracking**: Admin-only operational expense logging with server-side pagination, date-range filtering, and running expense totals.
- **Net Profit Monthly Reports**: Full 12-month financial breakdown per year comparing sales, expenses, and net profit.
- **User Management & RBAC**: Role-based access control (`admin` vs. `staff`) enforced via Laravel Sanctum token abilities, user CRUD, and immediate token revocation upon user deactivation.
- **Real-Time System Branding & Settings**: Admin-only Settings page to customize the business/system title and upload or reset a custom logo (PNG, JPG, JPEG, WebP, SVG up to 2MB) with live pre-save previews and instant real-time updates across the Header, Login Page, Footer, POS Receipt, and Browser Tab (title and favicon).

---

## Tech Stack

### Frontend (`/frontend`)
- **Framework & Build**: React 19, Vite 6, React Router 7
- **Styling & Icons**: Tailwind CSS v4 (`@tailwindcss/vite`), `tailwind-scrollbar`, Lucide React
- **Data & Visualization**: Axios, ApexCharts (`react-apexcharts`), TanStack React Table v8, `date-fns`, `react-datepicker`

### Backend (`/backend`)
- **Framework & Auth**: Laravel 10 (`^10.0`), Laravel Sanctum (`^3.3`), PHP `>= 8.1`
- **Database**: MySQL / MariaDB
- **Testing**: PHPUnit 10 (35 automated tests covering Auth, RBAC, User Management, Inventory & Stock, POS Sales, Expenses, Dashboard & Profit Reports, and System Settings)

---

## Project Structure

```text
wrs-pos/
├── backend/              # Laravel 10 REST API (Sanctum, migrations, seeders, PHPUnit tests)
├── frontend/             # React 19 + Vite 6 + Tailwind CSS v4 SPA
├── GIT.md                # Standardized Git commit & workflow guidelines
├── README.md             # Project overview and local setup guide
└── .gitignore            # Root monorepo ignore rules
```

---

## Prerequisites

- **PHP** `>= 8.1` (with `pdo_mysql`, `mbstring`, `openssl`, `fileinfo`, `gd`)
- **Composer** `>= 2.x`
- **MySQL / MariaDB** (e.g., XAMPP / Laragon / MySQL 8)
- **Node.js** `>= 20.0.0` and **npm**

---

## Local Setup Instructions

### 1. Database Setup
Create a MySQL database named `wrs_db` (for example via phpMyAdmin or MySQL CLI):

```sql
CREATE DATABASE wrs_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

### 2. Backend Setup (`/backend`)

```bash
cd backend

# Install PHP dependencies
composer install

# Create your local environment file
cp .env.example .env
```

Update `backend/.env` with your local MySQL credentials:

```env

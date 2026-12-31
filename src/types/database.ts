// Definisi tipe TypeScript untuk skema PostgreSQL & fungsi analitik di Supabase.
// Memastikan query & komponen UI aman dari typo nama kolom atau tipe data.

export type UserRole = "admin" | "viewer";

export type StockStatus = "kritis" | "menipis" | "aman";

export interface Profile {
  id: string;
  full_name: string | null;
  role: UserRole;
  created_at: string;
}

export interface Product {
  id: string;
  sku: string;
  name: string;
  brand: string;
  category: string;
  stock_qty: number;
  reorder_point: number;
  unit_price: number;
  created_at: string;
  updated_at: string;
}

export interface Sale {
  id: string;
  product_id: string;
  sale_date: string; // Format ISO date: YYYY-MM-DD
  qty_sold: number;
  revenue: number;
  created_at: string;
}

export interface DailySalesTrendPoint {
  sale_date: string; // YYYY-MM-DD
  qty_sold: number;
  revenue: number;
  moving_avg_7d: number;
}

export interface InventoryMetric {
  id: string;
  sku: string;
  name: string;
  brand: string;
  category: string;
  stock_qty: number;
  reorder_point: number;
  unit_price: number;
  total_sold_7d: number;
  total_sold_30d: number;
  revenue_30d: number;
  avg_daily_sales_7d: number;
  avg_daily_sales_30d: number;
  days_of_stock: number | null;
  stock_status: StockStatus;
}

export interface PriorityRestockItem {
  sku: string;
  product_name: string;
  risk_level: "high" | "medium" | "low";
  reason: string;
}

export interface OverstockAlertItem {
  sku: string;
  product_name: string;
  suggestion: string;
}

export interface AiInsightSummary {
  executive_summary: string;
  priority_restock: PriorityRestockItem[];
  overstock_alerts: OverstockAlertItem[];
  action_items: string[];
}

export interface AiInsight {
  id: string;
  generated_by: string | null;
  summary_json: AiInsightSummary;
  period_days: number;
  created_at: string;
}

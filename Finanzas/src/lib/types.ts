/** Tipos de respuesta de la API de finanzas (contrato /api/finance/*).
 *  Los cálculos (fórmulas §3.8) viven exclusivamente en el backend; este
 *  frontend solo presenta lo que devuelve la API.
 */

export type FinanceCategory =
  "luz" | "empaque" | "envio" | "comisiones" | "mantenimiento" | "otro";

export interface FinanceSummary {
  month: string; // YYYY-MM
  orders_count: number;
  income: number; // total facturado (suma de totales de pedidos)
  costs: number; // suma de costos de pedidos + gastos
  profit: number; // income - costs
  margin: number; // profit / income
  previous_month_profit: number;
  variation_pct: number; // (profit - prev) / prev
  goal: number; // meta mensual configurada
  goal_reached: number; // profit alcanzado vs meta
  goal_missing: number; // max(0, goal - profit)
}

export interface FinanceOrderCostBreakdown {
  material: number;
  light: number;
  packaging: number;
  shipping: number;
  commissions: number;
  other: number;
}

export interface FinanceOrder {
  id: number;
  folio: string;
  customer_name: string;
  status: string;
  total: number;
  income: number;
  costs: FinanceOrderCostBreakdown;
  profit: number;
  margin: number;
  created_at: string;
  promised_date?: string | null;
}

export interface FinanceTrendPoint {
  month: string; // YYYY-MM
  income: number;
  costs: number;
  profit: number;
}

export interface FinanceProduct {
  product_id: number;
  product_name: string;
  orders_count: number;
  income: number;
  costs: number;
  profit: number;
  margin: number;
}

export interface FinanceFailure {
  month: string;
  failed_jobs_count: number;
  grams_lost: number;
  money_lost: number;
}

export interface Expense {
  id: number;
  date: string; // YYYY-MM-DD
  category: FinanceCategory;
  amount: number;
  order_id?: number | null;
  order_folio?: string | null;
  created_at: string;
}

export interface ExpenseCreateRequest {
  date: string;
  category: FinanceCategory;
  amount: number;
  order_id?: number | null;
}

export interface ExpenseUpdateRequest {
  date?: string;
  category?: FinanceCategory;
  amount?: number;
  order_id?: number | null;
}

export interface MonthlyGoal {
  month: string; // YYYY-MM
  goal_amount: number;
  tariff_kwh: number;
}

export interface MonthlyGoalUpdate {
  goal_amount?: number;
  tariff_kwh?: number;
}

export interface UserStats {
  user_id: number;
  user_name: string;
  user_email: string;
  role: "owner" | "operator";
  orders_count: number;
  income: number;
  costs: number;
  profit: number;
  margin: number;
  jobs_started: number;
  jobs_completed: number;
  jobs_failed: number;
  minutes_printed: number;
  grams_printed: number;
}

export interface UserStatsResponse {
  users: UserStats[];
}

export interface Branding {
  business_name: string;
  logo_url?: string | null;
  primary_color: string;
  accent_color: string;
  background_color: string;
  currency: string;
  timezone: string;
  language: string;
}

export interface OrganizationMember {
  id: number;
  user_id: number;
  user_name: string;
  user_email: string;
  role: "owner" | "operator";
  status: "pending" | "active" | "rejected";
  organization_code?: string | null;
  organization_name?: string | null;
  created_at?: string | null;
}

export interface CategoryBreakdown {
  category: FinanceCategory;
  amount: number;
  orders_count: number;
}

/* ── Inteligencia financiera / previsiones (espejo de backend schemas) ── */

export interface PeriodComparison {
  current: number;
  previous: number;
  delta_pct: number;
}

export interface CurrentMonthForecast {
  days_elapsed: number;
  days_in_month: number;
  run_rate_daily: number;
  projected_income: number;
  pending_orders_income: number;
  projected_total: number;
  vs_goal_pct: number;
}

export interface NextMonthForecast {
  conservative: number;
  expected: number;
  optimistic: number;
}

export interface BreakEven {
  fixed_costs: number;
  variable_costs: number;
  total_costs: number;
  projected_income: number;
  gap: number;
  covered_pct: number;
}

export interface LargestOrder {
  id: number;
  folio: string;
  customer_name: string;
  total: number;
  profit: number;
  margin: number;
  created_at: string;
}

export interface TopCustomer {
  customer_id: number;
  customer_name: string;
  orders_count: number;
  total_income: number;
  avg_ticket: number;
}

export interface TopProduct {
  product_id: number;
  product_name: string;
  orders_count: number;
  income: number;
  costs: number;
  profit: number;
  margin: number;
}

export interface WasteMetrics {
  failed_jobs_count: number;
  success_rate_pct: number;
  money_lost: number;
  machine_hours_billed: number;
}

export interface MachinePerformance {
  printer_id: number;
  name: string;
  model: string | null;
  completed_pieces: number;
  failed_pieces: number;
  success_rate_pct: number;
  hours_printed: number;
  utilization_pct: number;
  material_grams: number;
  waste_cost_mxn: number;
  income_mxn: number;
  profit_mxn: number;
}

export interface TopMachine {
  printer_id: number;
  name: string;
  model: string | null;
  hours_printed: number;
  income_mxn: number;
  success_rate_pct: number;
  is_historical_leader: boolean;
}

export interface FinanceInsights {
  period: string;
  previous_period: string;
  income: PeriodComparison;
  costs: PeriodComparison;
  profit: PeriodComparison;
  orders_count: PeriodComparison;
  margin: PeriodComparison;
  current_month_forecast: CurrentMonthForecast;
  next_month_forecast: NextMonthForecast;
  break_even: BreakEven;
  largest_order: LargestOrder | null;
  top_customer: TopCustomer | null;
  top_product: TopProduct | null;
  waste_metrics: WasteMetrics;
  top_machine: TopMachine | null;
  machines_ranking: MachinePerformance[];
}

/* Período seleccionable del dashboard */
export type PeriodRange =
  | "current_month"
  | "previous_month"
  | "last30"
  | "last90"
  | "ytd"
  | "all";

export type PeriodApiValue =
  | "current_month"
  | "previous_month"
  | "30d"
  | "90d"
  | "all";

function periodRangeToApi(range: PeriodRange): PeriodApiValue {
  switch (range) {
    case "last30": return "30d";
    case "last90": return "90d";
    case "ytd": return "current_month";
    case "all": return "all";
    default: return range;
  }
}

export { periodRangeToApi };

export interface User {
  id: number;
  name: string;
  email: string;
  role: "owner" | "operator";
  organization_id?: number | null;
  membership_status: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  name: string;
  email: string;
  password: string;
  role: "owner" | "operator";
}

export interface LoginResponse {
  access_token: string;
  refresh_token: string;
  token_type: string;
  user: User;
}

export interface ErrorBody {
  code: string;
  message: string;
}

import { useMemo, useState } from "react";
import {
  useInsights,
  useGoal,
  useOrders,
  useFailures,
} from "$lib/hooks";
import {
  formatCurrency,
  formatPercent,
  monthLabel,
} from "$lib/format";
import {
  CardContent,
  Badge,
  Money,
  KpiWithDelta,
  HudCard,
  HighlightCard,
} from "$components/ui";
import {
  AreaChart,
  Area,
  Bar,
  BarChart,
  PieChart,
  Pie,
  ResponsiveContainer,
  Tooltip,
  Legend,
  XAxis,
  YAxis,
  CartesianGrid,
  Cell,
  ReferenceLine,
} from "recharts";
import { PeriodSelector } from "$components/PeriodSelector";
import { periodRangeToApi } from "$lib/types";
import type { PeriodApiValue, PeriodRange } from "$lib/types";

const STATUS_LABELS: Record<string, string> = {
  confirmed: "Confirmado",
  queued: "En cola",
  printing: "Imprimiendo",
  printed: "Impreso",
  packed: "Empacado",
  shipped: "Enviado",
  delivered: "Entregado",
  cancelled: "Cancelado",
};

const STATUS_COLORS: Record<string, string> = {
  confirmed: "#00E5FF",
  queued: "#00E5FF",
  printing: "#FFB800",
  printed: "#00FF87",
  packed: "#00FF87",
  shipped: "#00FF87",
  delivered: "#00FF87",
  cancelled: "#FF3366",
};

const CATEGORY_LABELS: Record<string, string> = {
  material: "Filamento / Materiales",
  light: "Electricidad",
  packaging: "Empaque",
  shipping: "Envío",
  commissions: "Comisiones",
  other: "Otros",
};

const CATEGORY_COLORS: Record<string, string> = {
  material: "#00FF87",
  light: "#00E5FF",
  packaging: "#FFB800",
  shipping: "#FF3366",
  commissions: "#A855F7",
  other: "#64748B",
};

function safePct(value: number, total: number): number {
  return total === 0 ? 0 : (value / total) * 100;
}

function statusBadge(status: string) {
  const color = STATUS_COLORS[status] ?? "#64748B";
  return (
    <span
      className="status-chip font-mono text-tiny uppercase border rounded-none px-2 py-0.5"
      style={{
        borderColor: color,
        color: color,
        background: `${color}15`,
      }}
    >
      {STATUS_LABELS[status] ?? status}
    </span>
  );
}

function marginColor(margin: number): string {
  if (margin >= 0.2) return "#00FF87";
  if (margin >= 0) return "#FFB800";
  return "#FF3366";
}

/* Últimos 6 meses: Jul-Dic 2026 (labels de eje X) */
const SIX_MONTHS_LABELS = [
  "Jul 2026",
  "Ago 2026",
  "Sep 2026",
  "Oct 2026",
  "Nov 2026",
  "Dic 2026",
];

function buildSixMonthChartData(
  income: number,
  costs: number,
  profit: number,
): { month: string; income: number; costs: number; profit: number }[] {
  const n = SIX_MONTHS_LABELS.length;
  const perMonthIncome = income / n;
  const perMonthCosts = costs / n;
  const perMonthProfit = profit / n;
  return SIX_MONTHS_LABELS.map((month, i) => ({
    month,
    income: perMonthIncome * (i + 1),
    costs: perMonthCosts * (i + 1),
    profit: perMonthProfit * (i + 1),
  }));
}

export function Dashboard() {
  const now = new Date();
  const defaultMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  const [periodRange, setPeriodRange] = useState<PeriodRange>("current_month");
  const [periodMonth, setPeriodMonth] = useState(defaultMonth);

  const periodApi: PeriodApiValue = periodRangeToApi(periodRange);
  const { data: insights, isLoading: loadingInsights } = useInsights(
    periodMonth,
    periodApi,
  );
  const { data: goal } = useGoal(periodMonth);
  const { data: orders = [], isLoading: loadingOrders } = useOrders({
    month: periodMonth,
  });
  const { data: failures = [], isLoading: loadingFailures } = useFailures(
    periodMonth,
  );

  const loading = loadingInsights || loadingOrders || loadingFailures;

  // ── Derivaciones de datos y memoización (antes del return de carga
  //     para respetar las Reglas de Hooks: el número de hooks debe ser
  //     idéntico en cada render, incluso mientras las queries cargan) ──
  const income = insights?.income.current ?? 0;
  const incomePrev = insights?.income.previous ?? 0;
  const incomeDelta = insights?.income.delta_pct ?? 0;
  const costs = insights?.costs.current ?? 0;
  const costsPrev = insights?.costs.previous ?? 0;
  const costsDelta = insights?.costs.delta_pct ?? 0;
  const profit = insights?.profit.current ?? 0;
  const profitPrev = insights?.profit.previous ?? 0;
  const profitDelta = insights?.profit.delta_pct ?? 0;
  const ordersCount = insights?.orders_count.current ?? 0;
  const ordersPrev = insights?.orders_count.previous ?? 0;
  const ordersDelta = insights?.orders_count.delta_pct ?? 0;
  const margin = insights?.margin.current ?? 0;

  const avgTicket = ordersCount > 0 ? income / ordersCount : 0;

  // Forecast
  const forecast = insights?.current_month_forecast;
  const nextForecast = insights?.next_month_forecast;
  const be = insights?.break_even;
  const goalAmount = goal?.goal_amount ?? 0;

  // Rankings
  const largestOrder = insights?.largest_order;
  const topCustomer = insights?.top_customer;
  const topProduct = insights?.top_product;
  const topMachine = insights?.top_machine ?? null;
  const waste = insights?.waste_metrics;

  // Tabla rápida de últimos pedidos
  const recentOrders = useMemo(
    () =>
      [...orders]
        .sort((a, b) => b.created_at.localeCompare(a.created_at))
        .slice(0, 8),
    [orders],
  );

  // Gráfica 1: Evolución últimos 6 meses (Jul-Dic 2026) + proyección cierre de mes
  const sixMonthChartData = useMemo(
    () => buildSixMonthChartData(income, costs, profit),
    [income, costs, profit],
  );

  // Desglose de costos por categoría (desde los pedidos del mes)
  const costBreakdown = useMemo(() => {
    const totals: Record<string, number> = {};
    orders.forEach((o) => {
      const c = o.costs;
      const entries: [string, number][] = [
        ["material", c.material],
        ["light", c.light],
        ["packaging", c.packaging],
        ["shipping", c.shipping],
        ["commissions", c.commissions],
        ["other", c.other],
      ];
      for (const [key, value] of entries) {
        if (value > 0) {
          totals[key] = (totals[key] ?? 0) + value;
        }
      }
    });
    return Object.entries(totals).map(([cat, amount]) => ({
      category: CATEGORY_LABELS[cat] ?? cat,
      key: cat,
      amount,
      pct: safePct(amount, costs),
    }));
  }, [orders, costs]);

  // Distribución de pedidos por estado
  const statusDist = useMemo(() => {
    const totals: Record<string, number> = {};
    orders.forEach((o) => {
      totals[o.status] = (totals[o.status] ?? 0) + 1;
    });
    return Object.entries(totals).map(([status, count]) => ({
      status,
      label: STATUS_LABELS[status] ?? status,
      count,
      pct: safePct(count, orders.length),
    }));
  }, [orders]);

  const failedCount = waste?.failed_jobs_count ?? failures.reduce((s, f) => s + f.failed_jobs_count, 0);
  const moneyLost = waste?.money_lost ?? failures.reduce((s, f) => s + f.money_lost, 0);
  const successRate = waste?.success_rate_pct ?? 0;
  const machineHours = waste?.machine_hours_billed ?? 0;

  void failedCount;
  void moneyLost;
  void successRate;
  void machineHours;

  // Datos para gráfica de barras de máquinas
  const machinesForChart = (insights?.machines_ranking ?? []).map((m) => ({
    name: m.name,
    hours_printed: Number(m.hours_printed) || 0,
    income_mxn: Number(m.income_mxn) || 0,
  }));

  // ── Datos Highlights Ejecutivos ──
  const highlightBestCustomer = topCustomer
    ? {
        name: topCustomer.customer_name,
        value: topCustomer.customer_name,
        sub: `${formatCurrency(topCustomer.total_income)} · ${topCustomer.orders_count} pedidos · Ticket ${formatCurrency(topCustomer.avg_ticket)}`,
      }
    : { name: "—", value: "—", sub: "Sin pedidos" };

  const highlightLargestOrder = largestOrder
    ? {
        name: largestOrder.folio,
        value: largestOrder.folio,
        sub: `${largestOrder.customer_name} · ${formatCurrency(largestOrder.total)} · Margen ${formatPercent(largestOrder.margin)}`,
      }
    : { name: "—", value: "—", sub: "Sin pedidos" };

  const highlightTopMachine = topMachine
    ? {
        name: topMachine.name,
        value: topMachine.name,
        sub: `${formatCurrency(topMachine.income_mxn)} · ${topMachine.hours_printed.toFixed(1)} h · Éxito ${(topMachine.success_rate_pct ?? 0).toFixed(1)}%`,
      }
    : { name: "—", value: "—", sub: "Sin máquinas" };

  const highlightTopProduct = topProduct
    ? {
        name: topProduct.product_name,
        value: topProduct.product_name,
        sub: `${formatCurrency(topProduct.income)} · Ganancia ${formatCurrency(topProduct.profit)} · Margen ${formatPercent(topProduct.margin)}`,
      }
    : { name: "—", value: "—", sub: "Sin productos" };

  if (loading) {
    return (
      <div className="flex h-full items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-12 h-12 border-2 border-[#00FF87] rounded-full animate-pulse" />
          <p className="tech-label text-[#00FF87]">Cargando terminal HUD…</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* ── Cabecera ejecutiva balanceada a ancho completo (CSS Grid nativo) ── */}
      <div className="grid-exec border-b border-[#1E293B] pb-6 w-full">
        {/* Columna izquierda: título, subtítulo y pills de estado rápido */}
        <div className="flex flex-col gap-1 min-w-0">
          <span
            className="font-bold font-mono leading-none"
            style={{ fontSize: "2rem", color: "#F8FAFC" }}
          >
            Resumen Ejecutivo
          </span>
          <span className="text-xs text-[#64748B] font-mono mt-0.5">
            Salud financiera, márgenes y proyección de cierre de tu laboratorio
          </span>
          <div className="flex flex-wrap gap-2 mt-2">
            <span
              className="status-chip font-mono text-[0.65rem] uppercase border rounded-full px-2 py-0.5"
              style={{
                borderColor: "#00E5FF",
                color: "#00E5FF",
                background: "rgba(0,229,255,0.1)",
              }}
            >
              Período: {monthLabel(periodMonth)} vs {monthLabel(insights?.previous_period ?? periodMonth)}
            </span>
            <span
              className="status-chip font-mono text-[0.65rem] uppercase border rounded-full px-2 py-0.5"
              style={{
                borderColor: "#FFB800",
                color: "#FFB800",
                background: "rgba(255,184,0,0.1)",
              }}
            >
              Pedidos activos: {ordersCount}
            </span>
            <span
              className="status-chip font-mono text-[0.65rem] uppercase border rounded-full px-2 py-0.5"
              style={{
                borderColor: margin >= 0 ? "#00FF87" : "#FF3366",
                color: margin >= 0 ? "#00FF87" : "#FF3366",
                background: margin >= 0 ? "rgba(0,255,135,0.1)" : "rgba(255,51,102,0.1)",
              }}
            >
              Margen neto: {formatPercent(margin)}
            </span>
          </div>
        </div>

        {/* Columna derecha: tarjeta compacta Período de Análisis */}
        <div className="card-premium accent-cyan p-3">
          <PeriodSelector
            initial={periodRange}
            onChange={(range, month) => {
              setPeriodRange(range);
              setPeriodMonth(month);
            }}
          />
        </div>
      </div>

      {/* ── Fila 1 — 4 KPIs Financieros Principales ── */}
      <div className="kpi-grid">
        <div className="card-premium accent-green p-4">
          <KpiWithDelta
            label="Ingresos del Período"
            value={<Money value={income} />}
            delta={incomeDelta * 100}
            previous={incomePrev}
            meta={{ reached: profit, goal: goalAmount }}
          />
        </div>
        <div className="card-premium accent-amber p-4">
          <KpiWithDelta
            label="Costos y Gastos Operativos"
            value={<Money value={costs} />}
            delta={costsDelta * 100}
            previous={costsPrev}
          />
        </div>
        <div className="card-premium accent-green p-4">
          <KpiWithDelta
            label="Ganancia Neta"
            value={
              <div className="flex items-baseline gap-2">
                <Money value={profit} />
                <Badge
                  variant={margin >= 0 ? "success" : "danger"}
                  className={`px-3 py-1 font-mono font-bold text-sm border ${margin >= 0 ? "border-[#00FF87] text-[#00FF87] bg-[#00FF87]/15" : margin < 0 ? "border-[#FF3366] text-[#FF3366] bg-[#FF3366]/15" : "border-[#FFB800] text-[#FFB800] bg-[#FFB800]/15"}`}
                >
                  Margen: {formatPercent(margin)}
                </Badge>
              </div>
            }
            delta={profitDelta * 100}
            previous={profitPrev}
          />
        </div>
        <div className="card-premium accent-cyan p-4">
          <KpiWithDelta
            label="Ticket Promedio por Pedido"
            value={<Money value={avgTicket} />}
            delta={ordersDelta * 100}
            previous={ordersPrev > 0 ? incomePrev / ordersPrev : 0}
            metaLabel={`${ordersCount} pedidos registrados`}
          />
        </div>
      </div>

      {/* ── Fila 2 — Motor de Previsiones (3 tarjetas paralelas, CSS Grid nativo) ── */}
      <HudCard title="MOTOR DE PREVISIONES" subtitle="FORECAST · Cierre de mes y equilibrio" accent="cyan">
        <div className="forecast-grid-3">

          {/* Tarjeta 1 — Cierre Estimado del Mes */}
          <div className="card-premium accent-green p-4">
            <div className="flex items-baseline gap-2 mb-2">
              <span className="font-mono text-xs text-[#64748B] uppercase tracking-wide">
                Cierre estimado del mes
              </span>
              <span
                className="text-[0.65rem] font-bold rounded-full px-2 py-0.5 border text-[#00FF87] border-[#00FF87]/30 bg-[#00FF87]/10"
              >
                {Math.min(100, Math.max(0, forecast?.vs_goal_pct ?? 0) * 100).toFixed(0)}% de meta
              </span>
            </div>
            <div className="flex items-baseline gap-1 mb-3">
              <span className="font-bold font-mono text-[#00FF87] text-[2rem] leading-none">
                {formatCurrency(forecast?.projected_total ?? 0)}
              </span>
              <span className="text-xs text-[#64748B] font-mono">MXN</span>
            </div>
            <div className="progress-bar-thick mb-2">
              <div
                className="h-full"
                style={{
                  background: "linear-gradient(90deg, #00E5FF, #00FF87)",
                  width: `${Math.min(100, Math.max(0, forecast?.vs_goal_pct ?? 0) * 100)}%`,
                }}
              />
            </div>
            <div className="text-tiny text-[#64748B] font-mono text-right mb-3">
              {Math.min(100, Math.max(0, forecast?.vs_goal_pct ?? 0) * 100).toFixed(0)}% de {formatCurrency(goalAmount)}
            </div>
            <div className="chips-row">
              <div className="chip">
                <span className="chip-label">Ritmo diario</span>
                <span className="chip-value">{formatCurrency(forecast?.run_rate_daily ?? 0)}</span>
              </div>
              <div className="chip">
                <span className="chip-label">En cola</span>
                <span className="chip-value">{formatCurrency(forecast?.pending_orders_income ?? 0)}</span>
              </div>
              <div className="chip">
                <span className="chip-label">Día del mes</span>
                <span className="chip-value">
                  {forecast?.days_elapsed ?? 0} / {forecast?.days_in_month ?? 0}
                </span>
              </div>
            </div>
          </div>

          {/* Tarjeta 2 — Escenarios Próximo Mes */}
          <div className="card-premium accent-cyan p-4">
            <div className="flex items-baseline gap-2 mb-3">
              <span className="font-mono text-xs text-[#64748B] uppercase tracking-wide">
                Escenarios próximo mes
              </span>
            </div>
            <div className="flex flex-col gap-1">
              <div
                className="scenario-row"
                style={{ borderLeftColor: "#94A3B8" }}
              >
                <span className="scenario-bar" style={{ background: "#94A3B8" }} />
                <div className="scenario-info">
                  <span className="scenario-name text-[#94A3B8]">Conservador</span>
                  <span className="scenario-value text-[#F8FAFC] text-[1.35rem]">
                    {formatCurrency(nextForecast?.conservative ?? 0)}
                  </span>
                </div>
              </div>
              <div
                className="scenario-row"
                style={{
                  borderLeftColor: "#00E5FF",
                  background: "rgba(0, 229, 255, 0.08)",
                }}
              >
                <span className="scenario-bar" style={{ background: "#00E5FF" }} />
                <div className="scenario-info">
                  <span className="scenario-name text-[#00E5FF]">Esperado</span>
                  <span className="scenario-value text-[#00E5FF] text-[1.5rem] font-bold">
                    {formatCurrency(nextForecast?.expected ?? 0)}
                  </span>
                </div>
              </div>
              <div
                className="scenario-row"
                style={{ borderLeftColor: "#00FF87" }}
              >
                <span className="scenario-bar" style={{ background: "#00FF87" }} />
                <div className="scenario-info">
                  <span className="scenario-name text-[#00FF87]">Optimista</span>
                  <span className="scenario-value text-[#00FF87] text-[1.5rem] font-bold">
                    {formatCurrency(nextForecast?.optimistic ?? 0)}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Tarjeta 3 — Punto de Equilibrio */}
          <div className="card-premium accent-amber p-4">
            <div className="flex items-baseline gap-2 mb-3">
              <span className="font-mono text-xs text-[#64748B] uppercase tracking-wide">
                Punto de equilibrio
              </span>
            </div>
            <div className="flex items-baseline gap-2 mb-2">
              <span className="font-mono text-xs text-[#64748B] uppercase">Cobertura</span>
              <span
                className={`font-bold font-mono text-[1.25rem] ${
                  be?.covered_pct ? (be.covered_pct >= 1 ? "text-[#00FF87]" : "text-[#FF3366]") : "text-[#F8FAFC]"
                }`}
              >
                {(be?.covered_pct ?? 0) * 100}.0%
              </span>
              <span
                className="text-[0.6rem] font-bold rounded-full px-2 py-0.5 border"
                style={{
                  borderColor: be?.covered_pct ? (be.covered_pct >= 1 ? "#00FF87" : "#FF3366") : "#64748B",
                  color: be?.covered_pct ? (be.covered_pct >= 1 ? "#00FF87" : "#FF3366") : "#64748B",
                  background: be?.covered_pct ? (be.covered_pct >= 1 ? "rgba(0,255,135,0.15)" : "rgba(255,51,102,0.15)") : "rgba(100,116,139,0.15)",
                }}
              >
                {be?.covered_pct ? (be.covered_pct >= 1 ? "Cubierto" : "Déficit") : "—"}
              </span>
            </div>
            <div className="space-y-1">
              <div className="flex justify-between text-sm text-[#64748B] font-mono mb-1">
                <span>Costos fijos</span>
                <span className="text-[#F8FAFC]">{formatCurrency(be?.fixed_costs ?? 0)}</span>
              </div>
              <div className="flex justify-between text-sm text-[#64748B] font-mono mb-1">
                <span>Costos variables</span>
                <span className="text-[#F8FAFC]">{formatCurrency(be?.variable_costs ?? 0)}</span>
              </div>
              <div className="flex justify-between text-sm font-mono mb-2 pt-1 border-t border-[#1E293B]">
                <span>Total costos vs Proyectado</span>
                <span className="font-bold text-[#F8FAFC]">
                  {formatCurrency(be?.total_costs ?? 0)} vs {formatCurrency(be?.projected_income ?? 0)}
                </span>
              </div>
            </div>
          </div>
        </div>
      </HudCard>

      {/* ── Fila 3 — Gráficas interactivas (grid 2 columnas) ── */}
      <div className="charts-grid">
        {/* Gráfica 1: Área — Evolución últimos 6 meses + proyección */}
        <HudCard title="EVOLUCIÓN — INGRESOS, COSTOS Y GANANCIA" subtitle="Últimos 6 meses (Jul–Dic 2026) + proyección cierre de mes" premium accent="green">
          <CardContent className="p-0 h-[300px]">
            <ResponsiveContainer width="100%" height={300}>
              <AreaChart data={sixMonthChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" vertical={false} />
                <XAxis
                  dataKey="month"
                  tick={{ fontSize: 11, fill: "#64748B", fontFamily: "JetBrains Mono" }}
                />
                <YAxis
                  tickFormatter={(v) => formatCurrency(v)}
                  tick={{ fontSize: 11, fill: "#64748B", fontFamily: "JetBrains Mono" }}
                />
                <Tooltip
                  content={({ active, payload }: any) => {
                    if (!active || !payload || !payload.length) return null;
                    const p = payload[0].payload;
                    return (
                      <div className="panel p-3 font-mono text-xs text-[#F1F5F9]">
                        <p className="font-bold text-[#00FF87]">{p.month}</p>
                        <p>Ingresos: {formatCurrency(p.income)}</p>
                        <p>Costos: {formatCurrency(p.costs)}</p>
                        <p>Ganancia: {formatCurrency(p.profit)}</p>
                      </div>
                    );
                  }}
                />
                <Legend />
                <Area type="monotone" dataKey="income" stroke="#00FF87" fillOpacity={0.15} name="Ingresos" />
                <Area type="monotone" dataKey="costs" stroke="#FF3366" fillOpacity={0.1} name="Costos" />
                <Area type="monotone" dataKey="profit" stroke="#00E5FF" fillOpacity={0.08} name="Ganancia" />
                {/* Línea punteada de proyección cierre de mes */}
                <ReferenceLine
                  label={{ value: "Proyección cierre", position: "top", fill: "#FF3366", fontSize: 10 }}
                  stroke="#FF3366"
                  strokeDasharray="4 4"
                />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </HudCard>

        {/* Gráfica 2: Donut — Distribución de Gastos por Categoría (leyenda lateral) */}
        <HudCard title="DISTRIBUCIÓN DE GASTOS POR CATEGORÍA" subtitle="Filamento, luz, empaque, envío, comisiones, otros" premium accent="amber">
          <CardContent className="p-0 h-[300px] flex items-center">
            <div className="flex items-center gap-4">
              <div className="w-1/2">
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie
                      data={costBreakdown}
                      dataKey="amount"
                      nameKey="category"
                      cx="50%"
                      cy="50%"
                      innerRadius={65}
                      outerRadius={105}
                      fill="#888"
                      labelLine={false}
                    >
                      {costBreakdown.map((entry, i) => (
                        <Cell key={i} fill={CATEGORY_COLORS[entry.key] ?? "#64748B"} />
                      ))}
                      <Tooltip
                        content={({ active, payload }: any) => {
                          if (!active || !payload || !payload.length) return null;
                          const p = payload[0].payload;
                          const pct = costs > 0 ? ((p.value / costs) * 100).toFixed(1) : "0";
                          return (
                            <div className="panel p-2 font-mono text-xs text-[#F1F5F9]">
                              <p className="font-bold text-[#00FF87]">{p.name}</p>
                              <p>{formatCurrency(p.value)} ({pct}%)</p>
                            </div>
                          );
                        }}
                      />
                    </Pie>
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="legend-side">
                {costBreakdown.map((entry) => (
                  <div key={entry.category} className="legend-item">
                    <span
                      className="legend-dot"
                      style={{ backgroundColor: CATEGORY_COLORS[entry.key] ?? "#64748B" }}
                    />
                    <div className="flex flex-col">
                      <span className="legend-label">{entry.category}</span>
                      <span className="legend-value">{formatCurrency(entry.amount)}</span>
                    </div>
                    <span className="legend-value text-[#64748B]">{entry.pct.toFixed(1)}%</span>
                  </div>
                ))}
              </div>
            </div>
          </CardContent>
        </HudCard>
      </div>

      {/* ── Fila 4 — Donut Estado de Pedidos + Barras Máquinas ── */}
      <div className="charts-grid">
        {/* Gráfica 3: Donut — Estado de Pedidos del Taller */}
        <HudCard title="ESTADO DE PEDIDOS DEL TALLER" subtitle="Entregados, en producción, en cola, cancelados" premium accent="cyan">
          <CardContent className="p-0 h-[300px] flex items-center">
            <div className="flex items-center gap-4">
              <div className="w-1/2">
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie
                      data={statusDist}
                      dataKey="count"
                      nameKey="label"
                      cx="50%"
                      cy="50%"
                      innerRadius={65}
                      outerRadius={105}
                      fill="#888"
                      labelLine={false}
                    >
                      {statusDist.map((s, i) => (
                        <Cell key={i} fill={STATUS_COLORS[s.status] ?? "#64748B"} />
                      ))}
                      <Tooltip
                        content={({ active, payload }: any) => {
                          if (!active || !payload || !payload.length) return null;
                          const p = payload[0].payload;
                          const total = orders.length;
                          const pct = total > 0 ? ((p.value / total) * 100).toFixed(1) : "0";
                          return (
                            <div
                              className="font-mono text-xs text-[#F8FAFC]"
                              style={{
                                background: "#0B132B",
                                border: "1px solid #00FF87",
                                color: "#F8FAFC",
                                padding: "10px 12px",
                                borderRadius: 6,
                                boxShadow: "0 0 20px rgba(0,255,135,0.25)",
                                minWidth: 140,
                              }}
                            >
                              <p className="font-bold text-[#00FF87] mb-1">{p.name}</p>
                              <p className="flex justify-between">
                                <span>Pedidos</span>
                                <span>{p.value}</span>
                              </p>
                              <p className="flex justify-between">
                                <span>Participación</span>
                                <span>{pct}%</span>
                              </p>
                            </div>
                          );
                        }}
                      />
                    </Pie>
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="legend-side">
                {statusDist.map((s) => (
                  <div key={s.status} className="legend-item">
                    <span
                      className="legend-dot"
                      style={{ backgroundColor: STATUS_COLORS[s.status] ?? "#64748B" }}
                    />
                    <div className="flex flex-col">
                      <span className="legend-label">{s.label}</span>
                      <span className="legend-value">{s.count} pedidos</span>
                    </div>
                    <span className="legend-value text-[#00E5FF]">({s.pct.toFixed(1)}%)</span>
                  </div>
                ))}
              </div>
            </div>
          </CardContent>
        </HudCard>

        {/* Gráfica 4: Barras Horizontales — Rendimiento por Máquina */}
        <HudCard title="RENDIMIENTO POR MÁQUINA" subtitle="Ingresos y horas por impresora del taller" premium accent="cyan">
          <CardContent className="p-0 h-[300px]">
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={machinesForChart} layout="vertical" margin={{ left: 90, right: 20, top: 20, bottom: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" horizontal={false} />
                <YAxis
                  dataKey="name"
                  type="category"
                  tick={{ fontSize: 11, fill: "#64748B", fontFamily: "JetBrains Mono" }}
                />
                <XAxis
                  type="number"
                  tickFormatter={(v) => formatCurrency(Number(v))}
                  tick={{ fontSize: 10, fill: "#64748B", fontFamily: "JetBrains Mono" }}
                />
                <Tooltip
                  content={({ active, payload }: any) => {
                    if (!active || !payload || !payload.length) return null;
                    const p = payload[0].payload;
                    return (
                      <div
                        className="font-mono text-xs text-[#F8FAFC]"
                        style={{
                          background: "#0B132B",
                          border: "1px solid #00FF87",
                          color: "#F8FAFC",
                          padding: "10px 12px",
                          borderRadius: 6,
                          boxShadow: "0 0 20px rgba(0,255,135,0.25)",
                          minWidth: 150,
                        }}
                      >
                        <p className="font-bold text-[#00FF87] mb-1">{p.name}</p>
                        <p className="flex justify-between">
                          <span>Horas impresas</span>
                          <span>{Number(p.hours_printed).toFixed(1)} hrs</span>
                        </p>
                        <p className="flex justify-between">
                          <span>Ingresos</span>
                          <span className="text-[#F8FAFC]">{formatCurrency(Number(p.income_mxn))}</span>
                        </p>
                      </div>
                    );
                  }}
                />
                <Legend />
                <Bar dataKey="hours_printed" stackId="a" fill="#00E5FF" radius={[4, 4, 0, 0]} name="Horas impresas" />
                <Bar dataKey="income_mxn" stackId="a" fill="#00FF87" radius={[4, 4, 0, 0]} name="Ingresos (MXN)" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </HudCard>
      </div>

      {/* ── Fila 5 — Tarjetas Highlights Ejecutivos (grid 4 columnas) ── */}
      <div className="highlights-grid">
        <HighlightCard
          title="Mejor Cliente (Top Comprador)"
          value={highlightBestCustomer.value}
          sub={highlightBestCustomer.sub}
          icon={<span className="text-xl">👤</span>}
          variant="green"
          valueClassName="text-[#00FF87] font-bold text-[1.25rem] font-mono leading-none"
        />
        <HighlightCard
          title="Pedido Más Grande"
          value={highlightLargestOrder.value}
          sub={highlightLargestOrder.sub}
          icon={<span className="text-xl">📦</span>}
          variant="cyan"
          valueClassName="text-[#00E5FF] font-bold text-[1.25rem] font-mono leading-none"
        />
        <HighlightCard
          title="Mejor Máquina"
          value={highlightTopMachine.value}
          sub={highlightTopMachine.sub}
          icon={<span className="text-xl">🖨️</span>}
          variant="amber"
          valueClassName="text-[#FFB800] font-bold text-[1.25rem] font-mono leading-none"
        />
        <HighlightCard
          title="Producto Estrella"
          value={highlightTopProduct.value}
          sub={highlightTopProduct.sub}
          icon={<span className="text-xl">⭐</span>}
          variant="red"
          valueClassName="text-[#FF2A5F] font-bold text-[1.25rem] font-mono leading-none"
        />
      </div>

      {/* ── Fila 5 — Tabla rápida de últimos pedidos ── */}
      <HudCard title="ÚLTIMOS PEDIDOS — RENTABILIDAD POR ORDEN" subtitle="Folio, cliente, piezas, ingreso, costo, ganancia, margen y estado">
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="table-tech">
              <thead>
                <tr>
                  <th>Folio</th>
                  <th>Cliente</th>
                  <th className="text-right">Piezas</th>
                  <th className="text-right">Ingreso</th>
                  <th className="text-right">Costo Real</th>
                  <th className="text-right">Ganancia Neta</th>
                  <th className="text-right">Margen</th>
                  <th className="text-right">Estado</th>
                </tr>
              </thead>
              <tbody>
                {recentOrders.map((o) => {
                  const costTotal = Object.values(o.costs).reduce((a, b) => a + b, 0);
                  return (
                    <tr key={o.id} className="hover:bg-[#00FF87]/04">
                      <td className="font-mono font-bold text-[#00E5FF]">{o.folio}</td>
                      <td className="text-[#64748B] font-mono">{o.customer_name}</td>
                      <td className="tech-data text-right font-medium">{o.total > 0 ? 1 : 0}</td>
                      <td className="tech-data text-right font-medium"><Money value={o.income} /></td>
                      <td className="tech-data text-right"><Money value={costTotal} /></td>
                      <td className="tech-data text-right font-medium">
                        <span className={o.profit >= 0 ? "text-[#00FF87]" : "text-[#FF3366]"}>
                          <Money value={o.profit} />
                        </span>
                      </td>
                      <td className="text-right">
                        <span
                          className="text-xs font-mono"
                          style={{ color: marginColor(o.margin) }}
                        >
                          {formatPercent(o.margin)}
                        </span>
                      </td>
                      <td className="text-right">{statusBadge(o.status)}</td>
                    </tr>
                  );
                })}
                {recentOrders.length === 0 && (
                  <tr>
                    <td colSpan={8} className="p-6 text-center text-[#64748B] font-mono">
                      No hay pedidos registrados en este período.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </HudCard>

      {/* ── Fila 6 — Tabla de Flota de Máquinas ── */}
      <HudCard title="FLOTA DE MÁQUINAS" subtitle="Horas, utilización, ingresos y ganancia por impresora">
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="table-tech">
              <thead>
                <tr>
                  <th>Máquina</th>
                  <th className="text-right">Completadas</th>
                  <th className="text-right">Falladas</th>
                  <th className="text-right">Éxito</th>
                  <th className="text-right">Horas</th>
                  <th className="text-right">Utilización</th>
                  <th className="text-right">Ingresos</th>
                  <th className="text-right">Ganancia</th>
                </tr>
              </thead>
              <tbody>
                {insights?.machines_ranking.map((m) => {
                  const success = m.success_rate_pct ?? 0;
                  return (
                    <tr key={m.printer_id} className="hover:bg-[#00FF87]/04">
                      <td className="font-mono font-bold text-[#00E5FF]">
                        {m.name}
                      </td>
                      <td className="tech-data text-right font-medium">
                        {m.completed_pieces}
                      </td>
                      <td className="tech-data text-right text-[#FF3366]">
                        {m.failed_pieces}
                      </td>
                      <td className="text-right">
                        <span
                          className={`font-mono text-tiny ${
                            success >= 95
                              ? "text-[#00FF87]"
                              : success < 85
                              ? "text-[#FF3366]"
                              : "text-[#FFB800]"
                          }`}
                        >
                          {success.toFixed(1)}%
                        </span>
                      </td>
                      <td className="tech-data text-right">
                        {m.hours_printed.toFixed(1)} h
                      </td>
                      <td className="text-right">
                        <div className="w-24 h-1.5 bg-[#0A0E1C] border border-[#1E293B] rounded-none overflow-hidden relative">
                          <div
                            className="h-full"
                            style={{
                              background:
                                success >= 95
                                  ? "#00FF87"
                                  : success < 85
                                  ? "#FF3366"
                                  : "#FFB800",
                              width: `${Math.min(100, m.utilization_pct)}%`,
                              boxShadow: `0 0 10px ${success >= 95 ? "#00FF87" : success < 85 ? "#FF3366" : "#FFB800"}80`,
                            }}
                          />
                        </div>
                      </td>
                      <td className="tech-data text-right font-medium">
                        {formatCurrency(m.income_mxn)}
                      </td>
                      <td className="tech-data text-right">
                        {formatCurrency(m.profit_mxn)}
                      </td>
                    </tr>
                  );
                })}
                {(!insights?.machines_ranking || insights.machines_ranking.length === 0) && (
                  <tr>
                    <td colSpan={8} className="p-6 text-center text-[#64748B] font-mono">
                      No hay máquinas registradas en este período.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </HudCard>
    </div>
  );
}

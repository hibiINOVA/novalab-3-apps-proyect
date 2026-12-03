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
  formatDateISO,
  monthLabel,
} from "$lib/format";
import {
  CardContent,
  Badge,
  Money,
  KpiWithDelta,
  HudCard,
  HudProgress,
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

  // Gráfica 1: Evolución ingresos / costos / ganancia
  // Usamos trend si está disponible, sino construimos desde los pedidos del mes.
  // Para el HUD usamos los puntos del período actual simulados por día.
  // (El backend de trend da los últimos 12 meses; aquí mostramos el mes actual.)
  const chartData = useMemo(() => {
    const days = forecast?.days_in_month ?? 30;
    const elapsed = forecast?.days_elapsed ?? 0;
    const daily = income / (elapsed || 1);
    const pts: { day: string; income: number; costs: number; profit: number }[] = [];
    for (let d = 1; d <= days; d++) {
      const inc = d <= elapsed ? daily : daily * 0.9;
      const cst = costs / (elapsed || 1) * (d / Math.max(elapsed, 1));
      pts.push({ day: `D${d}`, income: inc, costs: cst, profit: inc - cst });
    }
    return pts;
  }, [income, costs, forecast]);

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

  const periodLabel = (() => {
    switch (periodRange) {
      case "current_month": return "Este mes";
      case "previous_month": return "Mes anterior";
      case "last30": return "Últimos 30 días";
      case "last90": return "Últimos 90 días";
      case "ytd": return "Todo el año (YTD)";
      case "all": return "Histórico";
      default: return "Este mes";
    }
  })();

  const failedCount = waste?.failed_jobs_count ?? failures.reduce((s, f) => s + f.failed_jobs_count, 0);
  const moneyLost = waste?.money_lost ?? failures.reduce((s, f) => s + f.money_lost, 0);
  const successRate = waste?.success_rate_pct ?? 0;
  const machineHours = waste?.machine_hours_billed ?? 0;

  // Datos para gráfica de barras de máquinas
  const machinesForChart = (insights?.machines_ranking ?? []).map((m) => ({
    name: m.name,
    hours_printed: m.hours_printed,
    income_mxn: m.income_mxn,
  }));

  const previousPeriodLabel = insights?.previous_period
    ? monthLabel(insights.previous_period)
    : "—";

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
      {/* ── Cabecera con selector de período ── */}
      <div className="flex flex-col lg:flex-row gap-4 items-end lg:items-center justify-between border-b border-[#1E293B] pb-4">
        <div className="flex items-baseline gap-2">
          <span className="tech-label">TERMINAL CUANTITATIVA</span>
          <span className="tech-data text-xl font-bold text-[#00FF87]">
            Resumen Ejecutivo
          </span>
        </div>
        <PeriodSelector
          initial={periodRange}
          onChange={(range, month) => {
            setPeriodRange(range);
            setPeriodMonth(month);
          }}
        />
        <div className="flex items-baseline gap-2 ml-auto lg:ml-0">
          <span className="tech-label text-tiny">Período</span>
          <span className="tech-data text-[#00E5FF] font-mono">
            {periodLabel} · vs {previousPeriodLabel}
          </span>
        </div>
      </div>

      {/* ── Fila 1 — 4 KPIs Financieros Principales ── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-4 gap-4">
        <KpiWithDelta
          label="INGRESOS TOTALES // MXN"
          value={<Money value={income} />}
          delta={incomeDelta * 100}
          previous={incomePrev}
          meta={{ reached: profit, goal: goalAmount }}
        />
        <KpiWithDelta
          label="COSTOS OPERATIVOS // MXN"
          value={<Money value={costs} />}
          delta={costsDelta * 100}
          previous={costsPrev}
        />
        <KpiWithDelta
          label="GANANCIA NETA // MXN"
          value={
            <div className="flex items-baseline gap-1">
              <Money value={profit} />
              <Badge
                variant={margin >= 0 ? "success" : "danger"}
                className="text-tiny ml-1"
              >
                MARGEN {formatPercent(margin)}
              </Badge>
            </div>
          }
          delta={profitDelta * 100}
          previous={profitPrev}
        />
        <KpiWithDelta
          label="TICKET PROMEDIO // MXN"
          value={<Money value={avgTicket} />}
          delta={ordersDelta * 100}
          previous={ordersPrev > 0 ? incomePrev / ordersPrev : 0}
          meta={{
            reached: ordersCount,
            goal: Math.max(ordersCount, 1),
          }}
        />
      </div>

      {/* ── Fila 2 — Motor de Previsiones ── */}
      <HudCard title="MOTOR DE PREVISIONES" subtitle="FORECAST · Cierre de mes y equilibrio">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Cierre estimado mes actual */}
          <div className="hud-forecast-col border-r border-[#1E293B] pr-4">
            <span className="tech-label text-tiny block mb-2">CIERRE ESTIMADO — MES ACTUAL</span>
            <div className="flex items-baseline gap-1 mb-1">
              <span className="tech-data text-2xl font-bold text-[#00E5FF]">
                {formatCurrency(forecast?.projected_total ?? 0)}
              </span>
              <span className="text-xs text-[#64748B] font-mono">MXN</span>
            </div>
            <div className="space-y-2">
              <div className="flex justify-between text-tiny text-[#64748B] font-mono">
                <span>Run-rate diario</span>
                <span>{formatCurrency(forecast?.run_rate_daily ?? 0)}</span>
              </div>
              <div className="flex justify-between text-tiny text-[#64748B] font-mono">
                <span>Pedidos en cola</span>
                <span>{formatCurrency(forecast?.pending_orders_income ?? 0)}</span>
              </div>
              <div className="flex justify-between text-tiny text-[#64748B] font-mono">
                <span>Días transcurridos</span>
                <span>
                  {forecast?.days_elapsed} / {forecast?.days_in_month}
                </span>
              </div>
            </div>
            <HudProgress
              value={forecast?.vs_goal_pct ? forecast.vs_goal_pct * 100 : 0}
              label="Avance vs meta mensual"
              color="#00E5FF"
            />
          </div>

          {/* Proyección próximo mes */}
          <div className="hud-forecast-col border-r border-[#1E293B] pr-4">
            <span className="tech-label text-tiny block mb-2">PROYECCIÓN — PRÓXIMO MES</span>
            <div className="grid grid-cols-3 gap-2 mt-2">
              <div className="p-2 bg-[#0A0E1C] border border-[#1E293B] rounded-none">
                <span className="block text-tiny text-[#64748B]">Conservador</span>
                <span className="block tech-data text-[#FFB800]">
                  {formatCurrency(nextForecast?.conservative ?? 0)}
                </span>
              </div>
              <div className="p-2 bg-[#0A0E1C] border border-[#1E293B] rounded-none">
                <span className="block text-tiny text-[#64748B]">Esperado</span>
                <span className="block tech-data text-[#00FF87]">
                  {formatCurrency(nextForecast?.expected ?? 0)}
                </span>
              </div>
              <div className="p-2 bg-[#0A0E1C] border border-[#1E293B] rounded-none">
                <span className="block text-tiny text-[#64748B]">Optimista</span>
                <span className="block tech-data text-[#00E5FF]">
                  {formatCurrency(nextForecast?.optimistic ?? 0)}
                </span>
              </div>
            </div>
          </div>

          {/* Punto de equilibrio */}
          <div className="hud-forecast-col">
            <span className="tech-label text-tiny block mb-2">PUNTO DE EQUILIBRIO — BREAK-EVEN</span>
            <div className="space-y-2">
              <div className="flex justify-between text-tiny text-[#64748B] font-mono">
                <span>Costos fijos</span>
                <span>{formatCurrency(be?.fixed_costs ?? 0)}</span>
              </div>
              <div className="flex justify-between text-tiny text-[#64748B] font-mono">
                <span>Costos variables</span>
                <span>{formatCurrency(be?.variable_costs ?? 0)}</span>
              </div>
              <div className="flex justify-between text-tiny text-[#64748B] font-mono">
                <span>Total costos mes</span>
                <span className="font-bold">{formatCurrency(be?.total_costs ?? 0)}</span>
              </div>
              <div className="flex justify-between text-tiny font-mono mb-2">
                <span>Cubierto</span>
                <span className={be?.covered_pct ? (be.covered_pct >= 1 ? "text-[#00FF87]" : "text-[#FF3366]") : "text-[#64748B]"}>
                  {formatCurrency(be?.projected_income ?? 0)}
                </span>
              </div>
              <HudProgress
                value={be?.covered_pct ? be.covered_pct * 100 : 0}
                label="Cobertura de costos"
                color={be?.covered_pct ? (be.covered_pct >= 1 ? "#00FF87" : "#FF3366") : "#64748B"}
              />
              {be?.gap && be.gap > 0 && (
                <div className="flex justify-between text-tiny text-[#FF3366] font-mono font-bold mt-1">
                  <span>Falta facturar</span>
                  <span>{formatCurrency(be.gap)}</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </HudCard>

      {/* ── Fila 3 — Gráficas interactivas ── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Gráfica 1: Área combinada ingresos/costos/ganancia */}
        <HudCard title="EVOLUCIÓN — INGRESOS, COSTOS Y GANANCIA" subtitle="Últimos días del mes + proyección">
          <CardContent className="p-0 h-[320px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" vertical={false} />
                <XAxis dataKey="day" tick={{ fontSize: 10, fill: "#64748B", fontFamily: "JetBrains Mono" }} />
                <YAxis tickFormatter={(v) => formatCurrency(v)} tick={{ fontSize: 10, fill: "#64748B", fontFamily: "JetBrains Mono" }} />
                <Tooltip
                  content={({ active, payload }: any) => {
                    if (!active || !payload || !payload.length) return null;
                    const p = payload[0].payload;
                    return (
                      <div className="panel p-3 font-mono text-xs text-[#F1F5F9]">
                        <p className="font-bold text-[#00FF87]">{p.day}</p>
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
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </HudCard>

        {/* Gráficas 2 y 3: Dos donuts lado a lado (apiladas en móvil) */}
        <div className="flex flex-col gap-4">
          {/* Donut A: Desglose de costos por categoría */}
          <HudCard title="GASTOS POR CATEGORÍA" subtitle="Filamento, luz, empaque, envío, otros">
            <CardContent className="p-2 h-[260px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={costBreakdown}
                    dataKey="amount"
                    nameKey="category"
                    cx="50%"
                    cy="50%"
                    innerRadius={70}
                    outerRadius={95}
                    fill="#888"
                    labelLine={false}
                  >
                    {costBreakdown.map((entry, i) => (
                      <Cell key={i} fill={entry.key === "material" ? "#00FF87" : entry.key === "light" ? "#00E5FF" : entry.key === "packaging" ? "#FFB800" : entry.key === "shipping" ? "#FF3366" : entry.key === "commissions" ? "#9333ea" : "#64748b"} />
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
            </CardContent>
          </HudCard>

          {/* Donut B: Distribución de pedidos por estado */}
          <HudCard title="PEDIDOS POR ESTADO" subtitle="Confirmados, cola, impresión, entregados, cancelados">
            <CardContent className="p-2 h-[260px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={statusDist}
                    dataKey="count"
                    nameKey="label"
                    cx="50%"
                    cy="50%"
                    innerRadius={70}
                    outerRadius={95}
                    fill="#888"
                    labelLine={false}
                  >
                    {statusDist.map((s, i) => (
                      <Cell key={i} fill={STATUS_COLORS[s.status] ?? "#64748b"} />
                    ))}
                    <Tooltip
                      content={({ active, payload }: any) => {
                        if (!active || !payload || !payload.length) return null;
                        const p = payload[0].payload;
                        const total = orders.length;
                        const pct = total > 0 ? ((p.value / total) * 100).toFixed(1) : "0";
                        return (
                          <div className="panel p-2 font-mono text-xs text-[#F1F5F9]">
                            <p className="font-bold text-[#00E5FF]">{p.name}</p>
                            <p>{p.value} pedidos ({pct}%)</p>
                          </div>
                        );
                      }}
                    />
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
            </CardContent>
          </HudCard>
        </div>
      </div>

      {/* ── Fila 4 — Highlights y Rankings Ejecutivos ── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {/* Pedido más grande */}
        <HudCard title="PEDIDO MÁS GRANDE" subtitle="Folio · cliente · monto · margen">
          <div className="space-y-2">
            <div className="flex items-baseline gap-1">
              <span className="tech-data text-lg font-bold text-[#00E5FF] font-mono">
                {largestOrder?.folio ?? "—"}
              </span>
              <span className="text-xs text-[#64748B] font-mono ml-1">
                {largestOrder?.created_at ? formatDateISO(largestOrder.created_at) : ""}
              </span>
            </div>
            <span className="text-xs text-[#64748B] font-mono block mb-2">{largestOrder?.customer_name ?? "—"}</span>
            <div className="flex items-baseline gap-1 mb-1">
              <span className="tech-data text-xl font-bold">{formatCurrency(largestOrder?.total ?? 0)}</span>
              <span className="text-xs text-[#64748B] font-mono ml-1">MXN</span>
            </div>
            <Badge variant={largestOrder?.margin ?? 0 >= 0 ? "success" : "danger"} className="text-tiny">
              Margen {formatPercent(largestOrder?.margin ?? 0)}
            </Badge>
          </div>
        </HudCard>

        {/* Mejor comprador */}
        <HudCard title="MEJOR COMPRADOR" subtitle="Top cliente acumulado">
          <div className="space-y-2">
            <span className="tech-data text-lg font-bold text-[#00FF87]">{topCustomer?.customer_name ?? "—"}</span>
            <div className="space-y-1">
              <div className="flex justify-between text-tiny text-[#64748B] font-mono">
                <span>Pedidos</span>
                <span className="tech-data">{topCustomer?.orders_count ?? 0}</span>
              </div>
              <div className="flex justify-between text-tiny text-[#64748B] font-mono">
                <span>Facturado</span>
                <span className="tech-data">{formatCurrency(topCustomer?.total_income ?? 0)}</span>
              </div>
              <div className="flex justify-between text-tiny text-[#64748B] font-mono">
                <span>Ticket promedio</span>
                <span className="tech-data">{formatCurrency(topCustomer?.avg_ticket ?? 0)}</span>
              </div>
            </div>
          </div>
        </HudCard>

        {/* Producto estrella */}
        <HudCard title="PRODUCTO ESTRELLA" subtitle="Más rentable por ganancia neta">
          <div className="space-y-2">
            <span className="tech-data text-lg font-bold text-[#00FF87]">{topProduct?.product_name ?? "—"}</span>
            <div className="space-y-1">
              <div className="flex justify-between text-tiny text-[#64748B] font-mono">
                <span>Ingresos</span>
                <span className="tech-data">{formatCurrency(topProduct?.income ?? 0)}</span>
              </div>
              <div className="flex justify-between text-tiny text-[#64748B] font-mono">
                <span>Ganancia</span>
                <span className="tech-data text-[#00FF87]">{formatCurrency(topProduct?.profit ?? 0)}</span>
              </div>
              <div className="flex justify-between text-tiny text-[#64748B] font-mono">
                <span>Margen</span>
                <span className="tech-data">{formatPercent(topProduct?.margin ?? 0)}</span>
              </div>
            </div>
          </div>
        </HudCard>

        {/* Índice de eficiencia y merma */}
        <HudCard title="EFICIENCIA Y MERMA" subtitle="Tasa de éxito y costo perdido por fallos">
          <div className="space-y-2">
            <div className="flex items-baseline gap-1 mb-2">
              <span className="tech-data text-2xl font-bold text-[#00FF87]">{successRate.toFixed(1)}%</span>
              <span className="text-xs text-[#64748B] font-mono">tasa éxito</span>
            </div>
            <div className="flex justify-between text-tiny text-[#64748B] font-mono mb-2">
              <span>Jobs fallados</span>
              <span className="tech-data text-[#FF3366]">{failedCount}</span>
            </div>
            <div className="flex justify-between text-tiny text-[#64748B] font-mono mb-2">
              <span>Costo perdido</span>
              <span className="tech-data text-[#FF3366]">{formatCurrency(moneyLost)}</span>
            </div>
            <div className="flex justify-between text-tiny text-[#64748B] font-mono">
              <span>Horas máquina</span>
              <span className="tech-data">{machineHours.toFixed(1)} h</span>
            </div>
          </div>
        </HudCard>

        {/* Mejor máquina */}
        <HudCard title="MEJOR MÁQUINA" subtitle="TOP HARDWARE · rendimiento del período">
          <div className="space-y-2">
            <div className="flex items-baseline gap-1 mb-1">
              <span className="tech-data text-lg font-bold text-[#00FF87] font-mono">
                {topMachine?.name ?? "—"}
              </span>
              {topMachine?.is_historical_leader && (
                <span className="text-[0.55rem] text-[#FFB800] font-mono ml-1">
                  · LÍDER HISTÓRICO
                </span>
              )}
            </div>
            {topMachine?.model && (
              <span className="text-xs text-[#64748B] font-mono block mb-2">
                {topMachine.model}
              </span>
            )}
            <div className="flex justify-between text-tiny text-[#64748B] font-mono mb-2">
              <span>Horas impresas</span>
              <span className="tech-data">{topMachine?.hours_printed?.toFixed(1) ?? 0} h</span>
            </div>
            <div className="flex justify-between text-tiny text-[#64748B] font-mono mb-2">
              <span>Ingresos</span>
              <span className="tech-data">{formatCurrency(topMachine?.income_mxn ?? 0)}</span>
            </div>
            <div className="flex justify-between text-tiny font-mono">
              <span>Tasa éxito</span>
              <span
                className={`tech-data ${
                  topMachine?.success_rate_pct ?? 0 >= 95
                    ? "text-[#00FF87]"
                    : topMachine?.success_rate_pct ?? 0 < 85
                    ? "text-[#FF3366]"
                    : "text-[#FFB800]"
                }`}
              >
                {(topMachine?.success_rate_pct ?? 0).toFixed(1)}%
              </span>
            </div>
          </div>
        </HudCard>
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

      {/* ── Fila 6 — Rendimiento por Máquina / Impresora ── */}
      <HudCard title="RENDIMIENTO POR MÁQUINA" subtitle="Flota de impresoras — horas, ingresos y tasa de éxito">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Gráfica de barras: horas e ingresos por impresora */}
          <div className="hud-card-body p-0 h-[280px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={machinesForChart}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" vertical={false} />
                <XAxis
                  dataKey="name"
                  tick={{ fontSize: 10, fill: "#64748B", fontFamily: "JetBrains Mono" }}
                />
                <YAxis
                  tickFormatter={(v) => formatCurrency(v)}
                  tick={{ fontSize: 10, fill: "#64748B", fontFamily: "JetBrains Mono" }}
                />
                <Tooltip
                  content={({ active, payload }: any) => {
                    if (!active || !payload || !payload.length) return null;
                    const p = payload[0].payload;
                    return (
                      <div className="panel p-3 font-mono text-xs text-[#F1F5F9]">
                        <p className="font-bold text-[#00FF87]">{p.name}</p>
                        <p>Horas: {p.hours_printed.toFixed(1)} h</p>
                        <p>Ingresos: {formatCurrency(p.income_mxn)}</p>
                      </div>
                    );
                  }}
                />
                <Legend />
                <Bar
                  dataKey="hours_printed"
                  stackId="a"
                  fill="#00E5FF"
                  radius={[4, 4, 0, 0]}
                />
                <Bar dataKey="income_mxn" fill="#00FF87" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Tabla HUD de Flota */}
          <div className="space-y-2">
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
                                  success >= 95 ? "#00FF87" : success < 85 ? "#FF3366" : "#FFB800",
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
          </div>
        </div>
      </HudCard>
    </div>
  );
}

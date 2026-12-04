import { useMemo, useState } from "react";
import { useFailures, useInsights } from "$lib/hooks";
import { formatCurrency, monthLabel } from "$lib/format";
import type { PeriodApiValue } from "$lib/types";
import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
  KpiCard,
  Badge,
} from "$components/ui";
import {
  BarChart,
  Bar,
  Line,
  PieChart,
  Pie,
  ResponsiveContainer,
  Tooltip,
  Legend,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
} from "recharts";

const REFERENCE_GRAMS_PER_PIECE = 15; // g estimado por pieza cuando no hay dato real

function GramsWithFallback(f: any): number {
  if (f.grams_lost && f.grams_lost > 0) return f.grams_lost;
  if (f.failed_jobs_count > 0) return f.failed_jobs_count * REFERENCE_GRAMS_PER_PIECE;
  return 0;
}

function FailureTooltip({ active, payload }: any) {
  if (!active || !payload || !payload.length) return null;
  const p = payload[0].payload as any;
  return (
    <div className="panel p-3 font-mono text-xs text-[#F1F5F9]">
      <p className="font-bold text-[#00FF87]">{monthLabel(String(p.month))}</p>
      <p>Jobs fallados: {p.failed_jobs_count}</p>
      <p>Gramos perdidos: {GramsWithFallback(p).toLocaleString("es-MX")} g</p>
      <p>Dinero perdido: {formatCurrency(p.money_lost)}</p>
    </div>
  );
}

export function Failures() {
  const now = new Date();
  const defaultMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  const [month, setMonth] = useState(defaultMonth);
  const [view, setView] = useState<"month" | "historical">("historical");

  const { data: failures = [], isLoading } = useFailures(month);
  const { data: insights } = useInsights(month, "current_month" as PeriodApiValue);

  const sorted = useMemo(
    () => [...failures].sort((a, b) => b.month.localeCompare(a.month)),
    [failures],
  );

  const displayData = view === "month" ? sorted.filter((f) => f.month === month) : sorted;

  const totals = useMemo(
    () =>
      displayData.reduce(
        (a, f) => ({
          jobs: a.jobs + f.failed_jobs_count,
          grams: a.grams + GramsWithFallback(f),
          money: a.money + f.money_lost,
        }),
        { jobs: 0, grams: 0, money: 0 },
      ),
    [displayData],
  );

  const successRate = insights?.waste_metrics?.success_rate_pct ?? 0;
  const avgCostPerFailure = totals.jobs > 0 ? totals.money / totals.jobs : 0;

  const hasFailures = totals.jobs > 0;

  const chartData = sorted.slice(0, 6).reverse(); // últimos 6 meses, antiguo → reciente

  const machineData = (insights?.machines_ranking ?? [])
    .filter((m) => (m.failed_pieces ?? 0) > 0)
    .slice(0, 6);

  if (isLoading)
    return (
      <div className="flex h-full items-center justify-center">
        <div className="flex flex-col items-center gap-2">
          <div className="w-10 h-10 panel border-[#00FF87] animate-pulse" />
          <p className="tech-label text-center">Cargando fallas…</p>
        </div>
      </div>
    );

  return (
    <div className="space-y-6">
      {/* ── Encabezado ejecutivo a ancho completo ── */}
      <div
        className="flex w-full flex-col lg:flex-row gap-4 items-start lg:items-center justify-between border-b border-[#1E293B] pb-6"
      >
        <div className="flex flex-col gap-1 min-w-0">
          <span
            className="font-bold font-mono leading-none"
            style={{ fontSize: "1.85rem", color: "#F8FAFC" }}
          >
            Fallas y Merma
          </span>
          <span className="text-xs text-[#64748B] font-mono mt-0.5">
            Auditoría de desperdicio de material, impacto económico y tasa de
            éxito del taller
          </span>
          <div className="flex flex-wrap gap-2 mt-3">
            <span className="status-chip font-mono text-[0.65rem] uppercase border rounded-full px-2 py-0.5"
              style={{ borderColor: "#00E5FF", color: "#00E5FF", background: "rgba(0,229,255,0.1)" }}>
              Tasa de éxito: {successRate.toFixed(1)}%
            </span>
            <span className="status-chip font-mono text-[0.65rem] uppercase border rounded-full px-2 py-0.5"
              style={{ borderColor: "#FFB800", color: "#FFB800", background: "rgba(255,184,0,0.1)" }}>
                Costo promedio / fallo: {formatCurrency(avgCostPerFailure)}
            </span>
          </div>
        </div>
        <div className="flex items-end gap-3 w-full lg:w-auto justify-end">
          <div className="flex items-center gap-2">
            <label className="tech-label block text-xs">Mes</label>
            <input
              type="month"
              value={month}
              onChange={(e) => setMonth(e.target.value)}
              className="input-tech text-xs"
              style={{ colorScheme: "dark", width: "170px" }}
            />
          </div>
          <div className="flex items-center gap-1">
            <button
              onClick={() => setView("month")}
              className={`px-3 py-1.5 text-xs font-mono font-bold rounded-sm border transition-colors ${
                view === "month"
                  ? "bg-[#00FF87] text-[#0B132B] border-[#00FF87]"
                  : "bg-[#0A0E1C] text-[#F8FAFC] border-[#1E293B]"
              }`}
            >
              Mes
            </button>
            <button
              onClick={() => setView("historical")}
              className={`px-3 py-1.5 text-xs font-mono font-bold rounded-sm border transition-colors ${
                view === "historical"
                  ? "bg-[#00FF87] text-[#0B132B] border-[#00FF87]"
                  : "bg-[#0A0E1C] text-[#F8FAFC] border-[#1E293B]"
              }`}
            >
              Histórico
            </button>
          </div>
        </div>
      </div>

      {/* ── KPIs en grid de 4 columnas ── */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <KpiCard
          label="Jobs fallados"
          variant={hasFailures ? "danger" : "default"}
          className={`border ${hasFailures ? "border-[#FF3366]" : ""}`}
        >
          {totals.jobs}
        </KpiCard>
        <KpiCard
          label="Gramos perdidos"
          variant={hasFailures ? "warning" : "default"}
          className={`border ${hasFailures ? "border-[#FFB800]" : ""}`}
        >
          {totals.grams.toLocaleString("es-MX")} g
        </KpiCard>
        <KpiCard
          label="Dinero perdido // MXN"
          variant={hasFailures ? "danger" : "default"}
          className={`border ${hasFailures ? "border-[#FF3366]" : ""}`}
        >
          {formatCurrency(totals.money)}
        </KpiCard>
        <KpiCard
          label="Tasa de fallo %"
          variant={successRate >= 95 ? "success" : successRate >= 85 ? "warning" : "danger"}
          className={`border ${
            successRate >= 95 ? "border-[#00FF87]" : successRate >= 85 ? "border-[#FFB800]" : "border-[#FF3366]"
          }`}
        >
          {(100 - successRate).toFixed(1)} %
        </KpiCard>
      </div>

      {/* ── Gráficas de merma (grid 2 columnas) ── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Evolución Mensual de Merma */}
        <Card className="panel-highlight p-0">
          <CardHeader>
            <CardTitle className="flex items-baseline gap-2">
              <span className="tech-label text-[0.65rem]">Evolución Mensual de Merma</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4">
            <div className="h-[280px] w-full">
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#1E293B" />
                  <XAxis
                    dataKey="month"
                    tick={(v) => (
                      <span className="text-xs text-[#64748B] font-mono">
                        {monthLabel(String(v))}
                      </span>
                    )}
                  />
                  <YAxis
                    tickFormatter={(v) => formatCurrency(v)}
                    tick={{ fontSize: 10, fill: "#64748B", fontFamily: "JetBrains Mono" }}
                  />
                  <Tooltip content={FailureTooltip} />
                  <Legend />
                  <Bar dataKey="money_lost" stackId="a" fill="#FF3366" radius={[4, 4, 0, 0]} name="Dinero perdido (MXN)" />
                  <Bar dataKey="money_lost" stackId="a" fill="transparent" name="Invisible" />
                  <Line
                    type="monotone"
                    dataKey={(() => { return "money_lost"; }) as any}
                    stroke="#FFB800"
                    strokeWidth={2}
                    dot={false}
                    name="Gramos perdidos (g)"
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Fallas por Impresora */}
        <Card className="panel-highlight p-0">
          <CardHeader>
            <CardTitle className="flex items-baseline gap-2">
              <span className="tech-label text-[0.65rem]">Fallas por Impresora</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 flex items-center">
            <div className="flex items-center gap-4">
              <div className="w-1/2">
                <ResponsiveContainer width="100%" height={280}>
                  <PieChart>
                    <Pie
                      data={machineData}
                      dataKey="failed_pieces"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={70}
                      outerRadius={110}
                      fill="#888"
                      labelLine={false}
                    >
                      {machineData.map((_, i) => (
                        <Cell key={i} fill={["#FF3366", "#FFB800", "#00FF87", "#00E5FF", "#A855F7", "#64748B"][i % 6]} />
                      ))}
                      <Tooltip
                        content={({ active, payload }: any) => {
                          if (!active || !payload || !payload.length) return null;
                          const p = payload[0].payload as any;
                          const total = machineData.reduce((s, m) => s + (m.failed_pieces ?? 0), 0);
                          const pct = total > 0 ? ((p.value / total) * 100).toFixed(1) : "0";
                          return (
                            <div className="panel p-3 font-mono text-xs text-[#F1F5F9]">
                              <p className="font-bold text-[#00FF87]">{p.name}</p>
                              <p>Fallas: {p.value}</p>
                              <p>Participación: {pct}%</p>
                            </div>
                          );
                        }}
                      />
                    </Pie>
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="legend-side">
                {machineData.map((m) => (
                  <div key={m.printer_id} className="legend-item">
                    <span
                      className="legend-dot"
                      style={{
                        backgroundColor: ["#FF3366", "#FFB800", "#00FF87", "#00E5FF", "#A855F7", "#64748B"][
                          machineData.indexOf(m) % 6
                        ],
                      }}
                    />
                    <div className="flex flex-col">
                      <span className="legend-label">{m.name}</span>
                      <span className="legend-value">{m.failed_pieces} fallas</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* ── Tabla Detalle por mes ── */}
      <Card className="panel-highlight p-0">
        <CardHeader>
          <CardTitle className="flex items-baseline gap-2">
            <span className="tech-label text-[0.65rem]">
              Detalle por mes ({view === "month" ? monthLabel(month) : "Histórico"})
            </span>
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="table-tech">
              <thead>
                <tr>
                  <th>Mes</th>
                  <th className="text-right">Jobs fallados</th>
                  <th className="text-right">Gramos perdidos</th>
                  <th className="text-right">Dinero perdido</th>
                  <th className="text-right">Tasa de éxito (%)</th>
                  <th className="text-right">Costo prom. / fallo</th>
                </tr>
              </thead>
              <tbody>
                {displayData.map((f) => {
                  const grams = GramsWithFallback(f);
                  const rate = f.failed_jobs_count > 0 ? successRate : 100;
                  const avg = f.failed_jobs_count > 0 ? f.money_lost / f.failed_jobs_count : 0;
                  const isEstimated = f.grams_lost === 0 && f.failed_jobs_count > 0;
                  return (
                    <tr key={f.month}>
                      <td className="font-medium">{monthLabel(f.month)}</td>
                      <td className="tech-data text-right font-medium">
                        {f.failed_jobs_count}
                      </td>
                      <td className="tech-data text-right">
                        <span className={`font-mono ${isEstimated ? "text-[#FFB800]" : "text-[#F8FAFC]"}`}>
                          {grams.toLocaleString("es-MX")} g{isEstimated ? " (est.)" : ""}
                        </span>
                      </td>
                      <td className="tech-data text-right font-medium">
                        <Badge variant="danger" className="text-[0.7rem] px-2 py-0.5">
                          {formatCurrency(f.money_lost)}
                        </Badge>
                      </td>
                      <td className="tech-data text-right">
                        <span
                          className={`font-mono ${
                            rate >= 95 ? "text-[#00FF87]" : rate >= 85 ? "text-[#FFB800]" : "text-[#FF3366]"
                          }`}
                        >
                          {rate.toFixed(1)}%
                        </span>
                      </td>
                      <td className="tech-data text-right font-medium">
                        {formatCurrency(avg)}
                      </td>
                    </tr>
                  );
                })}
                {displayData.length > 0 && (
                  <tr className="font-bold border-t border-[#1E293B]">
                    <td className="text-[#64748B] font-mono">Total</td>
                    <td className="tech-data text-right font-medium">{totals.jobs}</td>
                    <td className="tech-data text-right">
                      {totals.grams.toLocaleString("es-MX")} g
                    </td>
                    <td className="tech-data text-right font-medium">
                      {formatCurrency(totals.money)}
                    </td>
                    <td className="tech-data text-right">
                      <span className={`font-mono ${
                        successRate >= 95 ? "text-[#00FF87]" : successRate >= 85 ? "text-[#FFB800]" : "text-[#FF3366]"
                      }`}>
                        {(100 - successRate).toFixed(1)}%
                      </span>
                    </td>
                    <td className="tech-data text-right font-medium">
                      {formatCurrency(avgCostPerFailure)}
                    </td>
                  </tr>
                )}
                {displayData.length === 0 && (
                  <tr>
                    <td colSpan={6} className="p-6 text-center text-[#64748B] font-mono">
                      No hay fallas registradas en este período.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          {displayData.some((f) => f.grams_lost === 0 && f.failed_jobs_count > 0) && (
            <p className="mt-3 text-[0.6rem] text-[#FFB800] font-mono">
              Nota: los gramos marcados con "(est.)" son una estimación
              (× {REFERENCE_GRAMS_PER_PIECE} g por pieza fallida) porque el
              backend no devolvió el peso real para ese mes.
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

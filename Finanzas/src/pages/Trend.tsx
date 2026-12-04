import { useTrend } from "$lib/hooks";
import { formatCurrency, monthLabel } from "$lib/format";
import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
  KpiCard,
} from "$components/ui";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";

interface CustomTooltipProps {
  active?: boolean;
  payload?: any[];
}

function CustomTooltip({ active, payload }: CustomTooltipProps) {
  if (!active || !payload || !payload.length) return null;
  const p = payload[0].payload as any;
  return (
    <div className="panel p-3 font-mono text-xs text-[#F1F5F9]">
      <p className="font-bold text-[#00FF87]">{monthLabel(String(p.month))}</p>
      <p>Ingresos: {formatCurrency(p.income)}</p>
      <p>Costos: {formatCurrency(p.costs)}</p>
      <p>Ganancia: {formatCurrency(p.profit)}</p>
    </div>
  );
}

export function Trend() {
  const { data: points = [], isLoading } = useTrend();

  if (isLoading)
    return (
      <div className="flex h-full items-center justify-center">
        <div className="flex flex-col items-center gap-2">
          <div className="w-10 h-10 panel border-[#00FF87] animate-pulse" />
          <p className="tech-label text-center">Cargando tendencia…</p>
        </div>
      </div>
    );

  const totalIncome = points.reduce((s, p) => s + p.income, 0);
  const totalCosts = points.reduce((s, p) => s + p.costs, 0);
  const totalProfit = points.reduce((s, p) => s + p.profit, 0);

  return (
    <div className="space-y-6">
      {/* ── Encabezado ejecutivo a ancho completo (CSS Grid nativo) ── */}
      <div className="grid-exec border-b border-[#1E293B] pb-6 w-full">
        <div className="flex flex-col gap-1 min-w-0">
          <span className="font-bold font-mono leading-none" style={{ fontSize: "1.85rem", color: "#F8FAFC" }}>
            Tendencias y Proyecciones
          </span>
          <span className="text-xs text-[#64748B] font-mono mt-0.5">
            Ingresos vs costos vs ganancia (F-06)
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <KpiCard label="Ingresos totales // MXN">
          {formatCurrency(totalIncome)}
        </KpiCard>
        <KpiCard label="Costos totales // LAB">
          {formatCurrency(totalCosts)}
        </KpiCard>
        <KpiCard label="Ganancia total // NET">
          {formatCurrency(totalProfit)}
        </KpiCard>
      </div>

      <Card className="panel-highlight p-0">
        <CardHeader>
          <CardTitle className="flex items-baseline gap-2">
            <span className="tech-label text-[0.65rem]">Evolución mensual</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="p-4">
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={points}>
              <CartesianGrid
                strokeDasharray="3 3"
                vertical={false}
                stroke="#1E293B"
              />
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
                tick={{ fontSize: 11, fill: "#64748B", fontFamily: "JetBrains Mono" }}
              />
              <Tooltip content={CustomTooltip} />
              <Legend />
              <Line
                name="Ingresos"
                type="monotone"
                dataKey="income"
                stroke="#00FF87"
              />
              <Line
                name="Costos"
                type="monotone"
                dataKey="costs"
                stroke="#FFB800"
              />
              <Line
                name="Ganancia"
                type="monotone"
                dataKey="profit"
                stroke="#00E5FF"
              />
            </LineChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
    </div>
  );
}

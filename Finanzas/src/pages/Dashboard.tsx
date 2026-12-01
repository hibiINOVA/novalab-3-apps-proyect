import { useSummary, useGoal, useUpdateGoal, useOrders } from "$lib/hooks";
import { formatCurrency, formatPercent, monthLabel } from "$lib/format";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Badge,
  Money,
  SectionTitle,
  KpiCard,
} from "$components/ui";

export function Dashboard() {
  const now = new Date();
  const month = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  const selectedMonth = month;

  const { data: summary, isLoading: loadingSummary } =
    useSummary(selectedMonth);
  const { data: goal, isPending: savingGoal } = useGoal(selectedMonth);
  const goalMutation = useUpdateGoal();
  const { data: orders = [], isLoading: loadingOrders } = useOrders({
    month: selectedMonth,
  });

  if (loadingSummary || loadingOrders) {
    return (
      <div className="flex h-full items-center justify-center">
        <div className="flex flex-col items-center gap-2">
          <div className="w-10 h-10 panel border-[#00FF87] animate-pulse" />
          <p className="tech-label text-center">Cargando resumen…</p>
        </div>
      </div>
    );
  }

  const avgOrder = summary?.orders_count
    ? summary.income / summary.orders_count
    : 0;
  const cancelled = orders.filter((o) => o.status === "cancelled").length;
  const delivered = orders.filter(
    (o) => o.status === "delivered" || o.status === "printed",
  ).length;

  const variation = summary?.variation_pct ?? 0;
  const variationTrend = variation >= 0 ? "up" : "down";
  const missing = summary?.goal_missing ?? 0;
  const progress = summary?.goal
    ? Math.min(100, (summary.goal_reached / summary.goal) * 100)
    : 0;

  return (
    <div className="space-y-6">
      <div className="flex items-baseline gap-2">
        <span className="tech-label">RESUMEN MENSUAL</span>
        <span className="tech-data text-sm">{monthLabel(selectedMonth)}</span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard label="PEDIDOS" value={summary?.orders_count ?? 0} />
        <KpiCard label="INGRESOS // MXN">
          <Money value={summary?.income ?? 0} />
        </KpiCard>
        <KpiCard label="COSTOS // LAB">
          <Money value={summary?.costs ?? 0} />
        </KpiCard>
        <KpiCard label="GANANCIA // NET">
          <div className="flex items-baseline gap-1">
            <Money value={summary?.profit ?? 0} />
            <Badge
              variant={summary?.margin! >= 0 ? "success" : "danger"}
              className="text-[0.65rem]"
            >
              MARGEN {formatPercent(summary?.margin ?? 0)}
            </Badge>
          </div>
        </KpiCard>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard label="PROMEDIO // PEDIDO">
          <Money value={avgOrder} />
        </KpiCard>
        <KpiCard label="ENTREGADOS">{delivered}</KpiCard>
        <KpiCard label="CANCELADOS">{cancelled}</KpiCard>
        <KpiCard label="MARGEN MEDIO">
          <Badge
            variant={summary?.margin! >= 0 ? "success" : "danger"}
            className="text-[0.65rem]"
          >
            {formatPercent(summary?.margin ?? 0)}
          </Badge>
        </KpiCard>
      </div>

      <SectionTitle>COMPARATIVA MES ANTERIOR</SectionTitle>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="panel-highlight p-5">
          <div className="flex items-baseline gap-2 mb-3">
            <span className="tech-data text-4xl font-bold">
              {formatPercent(Math.abs(variation))}
            </span>
            <span className="text-lg ml-1">
              {variationTrend === "up" ? "▲" : "▼"}
            </span>
          </div>
          <p className={`text-xs font-mono ${variationTrend === "up" ? "text-[#00FF87]" : "text-[#FF2A5F]"}`}>
            {variationTrend === "up" ? "subió" : "bajó"} vs mes anterior
          </p>
        </Card>

        <Card className="p-5 space-y-3">
          <div className="flex items-baseline gap-2">
            <span className="tech-label text-xs">META MENSUAL</span>
            <span className="tech-data text-sm">{formatPercent(progress)}</span>
          </div>
          <div className="w-full bg-[#0A0E1C] h-1.5 rounded-none border border-[#1E293B]">
            <div
              className="h-full bg-[#00FF87]"
              style={{ width: `${progress}%` }}
            />
          </div>
          <div className="flex justify-between text-xs text-[#64748B] font-mono">
            <span>Alcanzado</span>
            <span><Money value={summary?.goal_reached ?? 0} /></span>
          </div>
          {missing > 0 ? (
            <div className="flex justify-between text-xs text-[#FF2A5F] font-mono font-bold">
              <span>Te faltan</span>
              <span>{formatCurrency(missing)} para tu meta</span>
            </div>
          ) : (
            <div className="flex justify-between text-xs text-[#00FF87] font-mono font-bold">
              <span>Meta</span>
              <span>cumplida ✓</span>
            </div>
          )}
          <div className="pt-3 flex gap-2">
            <input
              type="number"
              step="0.01"
              defaultValue={goal?.goal_amount?.toString() ?? ""}
              className="input-tech flex-1"
              onBlur={(e) => {
                const v = parseFloat(e.target.value);
                if (!isNaN(v)) {
                  goalMutation.mutate({
                    month: selectedMonth,
                    body: { goal_amount: v },
                  });
                }
              }}
            />
            <button
              disabled={savingGoal}
              className="btn-primary"
            >
              Guardar meta
            </button>
          </div>
        </Card>
      </div>
    </div>
  );
}

import { useMemo, useState } from "react";
import { useFailures } from "$lib/hooks";
import { formatCurrency, monthLabel } from "$lib/format";
import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
  KpiCard,
  Badge,
} from "$components/ui";

export function Failures() {
  const now = new Date();
  const defaultMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  const [month, setMonth] = useState(defaultMonth);
  const { data: failures = [], isLoading } = useFailures(month);

  // Ordenar del mes más reciente al más antiguo
  const sorted = useMemo(
    () => [...failures].sort((a, b) => b.month.localeCompare(a.month)),
    [failures],
  );

  const totals = useMemo(
    () =>
      sorted.reduce(
        (a, f) => ({
          jobs: a.jobs + f.failed_jobs_count,
          grams: a.grams + f.grams_lost,
          money: a.money + f.money_lost,
        }),
        { jobs: 0, grams: 0, money: 0 },
      ),
    [sorted],
  );

  const hasFailures = totals.jobs > 0;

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
      {/* ── Encabezado a ancho completo ── */}
      <div
        className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between w-full border-b border-[#1E293B] pb-4"
      >
        <div className="flex flex-col gap-1">
          <span className="tech-label text-xs tracking-wider uppercase">
            FALLAS Y MERMA
          </span>
          <span
            className="font-bold font-mono leading-none"
            style={{ fontSize: "1.75rem", color: "#F8FAFC" }}
          >
            Fallas y Merma
          </span>
          <span className="text-xs text-[#64748B] font-mono mt-0.5">
            Métricas de fallas de impresión y material perdido del período
            seleccionado.
          </span>
        </div>
        <div className="relative flex items-end">
          <label className="tech-label block mb-1">Mes</label>
          <input
            type="month"
            value={month}
            onChange={(e) => setMonth(e.target.value)}
            className="input-tech"
            style={{ colorScheme: "dark", maxWidth: "240px" }}
          />
        </div>
      </div>

      {/* ── KPIs en grid de 3 columnas ── */}
      <div className="grid grid-cols-3 gap-4">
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
      </div>

      {/* ── Tabla Detalle por mes ── */}
      <Card className="panel-highlight p-0">
        <CardHeader>
          <CardTitle className="flex items-baseline gap-2">
            <span className="tech-label text-[0.65rem]">Detalle por mes</span>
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
                </tr>
              </thead>
              <tbody>
                {sorted.map((f) => (
                  <tr key={f.month}>
                    <td className="font-medium">{monthLabel(f.month)}</td>
                    <td className="tech-data text-right font-medium">
                      {f.failed_jobs_count}
                    </td>
                    <td className="tech-data text-right">
                      {f.grams_lost.toLocaleString("es-MX")} g
                    </td>
                    <td className="tech-data text-right font-medium">
                      <Badge variant="danger" className="text-[0.7rem] px-2 py-0.5">
                        {formatCurrency(f.money_lost)}
                      </Badge>
                    </td>
                  </tr>
                ))}
                {sorted.length > 0 && (
                  <tr className="font-bold border-t border-[#1E293B]">
                    <td className="text-[#64748B] font-mono">Total</td>
                    <td className="tech-data text-right font-medium">
                      {totals.jobs}
                    </td>
                    <td className="tech-data text-right">
                      {totals.grams.toLocaleString("es-MX")} g
                    </td>
                    <td className="tech-data text-right font-medium">
                      {formatCurrency(totals.money)}
                    </td>
                  </tr>
                )}
                {sorted.length === 0 && (
                  <tr>
                    <td colSpan={4} className="p-6 text-center text-[#64748B] font-mono">
                      No hay fallas registradas en este mes.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

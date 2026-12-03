import { useMemo, useState } from "react";
import { useFailures } from "$lib/hooks";
import { formatCurrency, monthLabel } from "$lib/format";
import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
  KpiCard,
} from "$components/ui";

export function Failures() {
  const now = new Date();
  const defaultMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  const [month, setMonth] = useState(defaultMonth);
  const { data: failures = [], isLoading } = useFailures(month);

  // Memoizada antes del retorno condicional de carga para respetar las
  // Reglas de Hooks (mismo número de hooks en cada render).
  const totals = useMemo(
    () =>
      failures.reduce(
        (a, f) => ({
          jobs: a.jobs + f.failed_jobs_count,
          grams: a.grams + f.grams_lost,
          money: a.money + f.money_lost,
        }),
        { jobs: 0, grams: 0, money: 0 },
      ),
    [failures],
  );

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
      <div className="flex flex-col sm:flex-row gap-3 items-end sm:items-center justify-between">
        <div className="flex items-baseline gap-2">
          <span className="tech-label">COSTO DE FALLAS</span>
          <span className="tech-data text-sm">{monthLabel(month)}</span>
        </div>
        <div className="relative">
          <label className="tech-label block mb-1">Mes</label>
          <input
            type="month"
            value={month}
            onChange={(e) => setMonth(e.target.value)}
            className="input-tech"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <KpiCard label="Jobs fallados">{totals.jobs}</KpiCard>
        <KpiCard label="Gramos perdidos">
          {totals.grams.toLocaleString("es-MX")} g
        </KpiCard>
        <KpiCard label="Dinero perdido // MXN">
          {formatCurrency(totals.money)}
        </KpiCard>
      </div>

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
                {failures.map((f) => (
                  <tr key={f.month}>
                    <td className="font-medium">{monthLabel(f.month)}</td>
                    <td className="tech-data text-right font-medium">{f.failed_jobs_count}</td>
                    <td className="tech-data text-right">
                      {f.grams_lost.toLocaleString("es-MX")} g
                    </td>
                    <td className="tech-data text-right font-medium">
                      {formatCurrency(f.money_lost)}
                    </td>
                  </tr>
                ))}
                {failures.length === 0 && (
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

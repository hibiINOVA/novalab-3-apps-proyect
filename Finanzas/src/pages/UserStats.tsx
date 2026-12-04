import { useUserStats } from "$lib/hooks";
import { formatPercent } from "$lib/format";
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

const ROLE_LABELS: Record<string, string> = {
  owner: "Dueño",
  operator: "Operador",
};

export function UserStats() {
  const { data, isLoading } = useUserStats();

  if (isLoading)
    return (
      <div className="flex h-full items-center justify-center">
        <div className="flex flex-col items-center gap-2">
          <div className="w-10 h-10 panel border-[#00FF87] animate-pulse" />
          <p className="tech-label text-center">Cargando estadísticas…</p>
        </div>
      </div>
    );

  const users = data?.users ?? [];

  const totals = users.reduce(
    (a, u) => ({
      orders: a.orders + u.orders_count,
      income: a.income + u.income,
      costs: a.costs + u.costs,
      profit: a.profit + u.profit,
      jobsStarted: a.jobsStarted + u.jobs_started,
      jobsCompleted: a.jobsCompleted + u.jobs_completed,
      jobsFailed: a.jobsFailed + u.jobs_failed,
      minutes: a.minutes + u.minutes_printed,
      grams: a.grams + u.grams_printed,
    }),
    {
      orders: 0,
      income: 0,
      costs: 0,
      profit: 0,
      jobsStarted: 0,
      jobsCompleted: 0,
      jobsFailed: 0,
      minutes: 0,
      grams: 0,
    },
  );

  return (
    <div className="space-y-6">
      {/* ── Encabezado ejecutivo a ancho completo (CSS Grid nativo) ── */}
      <div className="grid-exec border-b border-[#1E293B] pb-6 w-full">
        <div className="flex flex-col gap-1 min-w-0">
          <span className="font-bold font-mono leading-none" style={{ fontSize: "1.85rem", color: "#F8FAFC" }}>
            Estadísticas por Usuario
          </span>
          <span className="text-xs text-[#64748B] font-mono mt-0.5">
            Métricas de cada operador de la organización: órdenes, ingresos,
            costos, ganancia y trabajos de impresión.
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard label="Usuarios">{users.length}</KpiCard>
        <KpiCard label="Órdenes totales">{totals.orders}</KpiCard>
        <KpiCard label="Ingresos totales // MXN">
          <Money value={totals.income} />
        </KpiCard>
        <KpiCard label="Ganancia total // NET">
          <Money value={totals.profit} />
        </KpiCard>
      </div>

      <Card className="panel-highlight p-0">
        <CardHeader>
          <CardTitle className="flex items-baseline gap-2">
            <span className="tech-label text-[0.65rem]">{users.length} usuario(s)</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="table-tech">
              <thead>
                <tr>
                  <th>Usuario</th>
                  <th className="text-right">Rol</th>
                  <th className="text-right">Órdenes</th>
                  <th className="text-right">Ingresos</th>
                  <th className="text-right">Costos</th>
                  <th className="text-right">Ganancia</th>
                  <th className="text-right">Margen</th>
                  <th className="text-right">Jobs</th>
                  <th className="text-right">Completados</th>
                  <th className="text-right">Fallados</th>
                  <th className="text-right">Minutos impresos</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.user_id}>
                    <td className="font-medium">{u.user_name}</td>
                    <td className="text-right text-[#64748B] font-mono">{u.user_email}</td>
                    <td className="text-right">
                      <Badge variant="default">{ROLE_LABELS[u.role]}</Badge>
                    </td>
                    <td className="tech-data text-right font-medium">{u.orders_count}</td>
                    <td className="tech-data text-right font-medium">
                      <Money value={u.income} />
                    </td>
                    <td className="tech-data text-right">
                      <Money value={u.costs} />
                    </td>
                    <td className="tech-data text-right font-medium">
                      <Money value={u.profit} />
                    </td>
                    <td className="text-right">
                      <Badge variant={u.margin >= 0 ? "success" : "danger"}>
                        {formatPercent(u.margin)}
                      </Badge>
                    </td>
                    <td className="tech-data text-right">{u.jobs_started}</td>
                    <td className="tech-data text-right text-[#00FF87]">
                      {u.jobs_completed}
                    </td>
                    <td className="tech-data text-right text-[#FF2A5F]">
                      {u.jobs_failed}
                    </td>
                    <td className="tech-data text-right">
                      {u.minutes_printed.toLocaleString("es-MX")}
                    </td>
                  </tr>
                ))}
                {users.length === 0 && (
                  <tr>
                    <td colSpan={11} className="p-6 text-center text-[#64748B] font-mono">
                      No hay estadísticas de usuarios aún.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-xs text-[#64748B] font-mono">
            Nota: las métricas se atribuyen al usuario que creó la orden o
            inició el job de impresión. Requieren que los datos hayan sido
            generados con el backend actualizado (campo `user_id` en órdenes y
            jobs).
          </p>
        </CardContent>
      </Card>

      {totals.jobsStarted > 0 && (
        <Card className="panel p-5 space-y-3">
          <SectionTitle>Resumen de impresión</SectionTitle>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <Card className="p-3">
              <CardHeader>
                <CardTitle className="text-xs">Jobs iniciados</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="tech-data text-xl">{totals.jobsStarted}</div>
              </CardContent>
            </Card>
            <Card className="p-3">
              <CardHeader>
                <CardTitle className="text-xs">Completados</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="tech-data text-xl text-[#00FF87]">{totals.jobsCompleted}</div>
              </CardContent>
            </Card>
            <Card className="p-3">
              <CardHeader>
                <CardTitle className="text-xs">Fallados</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="tech-data text-xl text-[#FF2A5F]">{totals.jobsFailed}</div>
              </CardContent>
            </Card>
            <Card className="p-3">
              <CardHeader>
                <CardTitle className="text-xs">Minutos impresos</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="tech-data text-xl">{totals.minutes.toLocaleString("es-MX")}</div>
              </CardContent>
            </Card>
          </div>
        </Card>
      )}
    </div>
  );
}

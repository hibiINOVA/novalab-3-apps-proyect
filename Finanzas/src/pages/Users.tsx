import { useMembers } from "$lib/hooks";
import { formatDateISO } from "$lib/format";
import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
  Badge,
  SectionTitle,
  KpiCard,
} from "$components/ui";

const ROLE_LABELS: Record<string, string> = {
  owner: "Dueño",
  operator: "Operador",
};

const STATUS_LABELS: Record<string, string> = {
  active: "Activo",
  pending: "Pendiente",
  rejected: "Rechazado",
};

export function Users() {
  const { data: members = [], isLoading } = useMembers();

  if (isLoading)
    return (
      <div className="flex h-full items-center justify-center">
        <div className="flex flex-col items-center gap-2">
          <div className="w-10 h-10 panel border-[#00FF87] animate-pulse" />
          <p className="tech-label text-center">Cargando miembros…</p>
        </div>
      </div>
    );

  const owners = members.filter((m) => m.role === "owner").length;
  const operators = members.filter((m) => m.role === "operator").length;
  const active = members.filter((m) => m.status === "active").length;
  const pending = members.filter((m) => m.status === "pending").length;

  return (
    <div className="space-y-6">
      {/* ── Encabezado ejecutivo a ancho completo (CSS Grid nativo) ── */}
      <div className="grid-exec border-b border-[#1E293B] pb-6 w-full">
        <div className="flex flex-col gap-1 min-w-0">
          <span className="font-bold font-mono leading-none" style={{ fontSize: "1.85rem", color: "#F8FAFC" }}>
            Equipo y Productividad
          </span>
          <span className="text-xs text-[#64748B] font-mono mt-0.5">
            Usuarios con acceso a la organización y sus roles (multi-tenant)
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <KpiCard label="Miembros totales">{members.length}</KpiCard>
        <KpiCard label="Dueños">{owners}</KpiCard>
        <KpiCard label="Operadores">{operators}</KpiCard>
        <KpiCard label="Activos">{active}</KpiCard>
      </div>

      <Card className="panel-highlight p-0">
        <CardHeader>
          <CardTitle className="flex items-baseline gap-2">
            <span className="tech-label text-[0.65rem]">{members.length} miembro(s)</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="table-tech">
              <thead>
                <tr>
                  <th>Usuario</th>
                  <th>Correo</th>
                  <th className="text-right">Rol</th>
                  <th className="text-right">Estado</th>
                  <th className="text-right">Org.</th>
                  <th className="text-right">Desde</th>
                </tr>
              </thead>
              <tbody>
                {members.map((m) => (
                  <tr key={m.id}>
                    <td className="font-medium">{m.user_name}</td>
                    <td className="text-[#64748B] font-mono">{m.user_email}</td>
                    <td className="text-right">
                      <Badge variant="default">{ROLE_LABELS[m.role]}</Badge>
                    </td>
                    <td className="text-right">
                      <Badge
                        variant={
                          m.status === "active"
                            ? "success"
                            : m.status === "pending"
                              ? "warning"
                              : "danger"
                        }
                      >
                        {STATUS_LABELS[m.status]}
                      </Badge>
                    </td>
                    <td className="tech-data text-right font-medium">
                      {m.organization_code ?? "—"}
                    </td>
                    <td className="text-[#64748B] font-mono text-right">
                      {m.created_at ? formatDateISO(m.created_at) : "—"}
                    </td>
                  </tr>
                ))}
                {members.length === 0 && (
                  <tr>
                    <td colSpan={6} className="p-6 text-center text-[#64748B] font-mono">
                      No hay miembros activos en esta organización.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {pending > 0 && (
        <Card className="panel p-5">
          <SectionTitle>Solicitudes pendientes ({pending})</SectionTitle>
          <p className="text-xs text-[#64748B] font-mono">
            Hay {pending} solicitud(es) de operador(es) esperando aprobación.
            Usa la app de Producción (pestaña de organización) para aceptarlas
            o rechazarlas.
          </p>
        </Card>
      )}
    </div>
  );
}

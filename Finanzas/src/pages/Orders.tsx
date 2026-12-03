import { useState, useMemo } from "react";
import { useOrders } from "$lib/hooks";
import { formatDateISO, formatPercent, monthLabel } from "$lib/format";
import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
  Badge,
  Money,
} from "$components/ui";

const STATUS_ORDER: Record<string, number> = {
  confirmed: 0,
  queued: 1,
  printing: 2,
  printed: 3,
  packed: 4,
  shipped: 5,
  delivered: 6,
  cancelled: 7,
};

export function csvExport(filename: string, headers: string[], rows: any[][]) {
  const esc = (v: any) => {
    const s = String(v ?? "");
    return /[,"\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const csv = [headers, ...rows.map((r) => r.map(esc).join(","))].join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function Orders() {
  const now = new Date();
  const defaultMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  const [month, setMonth] = useState(defaultMonth);
  const [statusFilter, setStatusFilter] = useState<string>("");
  const [q, setQ] = useState("");
  const [sort, setSort] = useState<"folio" | "total" | "created">("folio");
  const [dir, setDir] = useState<"asc" | "desc">("asc");

  const {
    data: orders = [],
    isLoading,
    error,
  } = useOrders({
    month,
    status: statusFilter || undefined,
    q: q || undefined,
  });

  // Memoizada antes de los retornos condicionales de carga/error para
  // respetar las Reglas de Hooks (mismo número de hooks en cada render).
  const sorted = useMemo(() => {
    return [...orders].sort((a, b) => {
      let cmp = 0;
      if (sort === "folio") cmp = a.folio.localeCompare(b.folio);
      else if (sort === "total") cmp = a.total - b.total;
      else cmp = a.created_at.localeCompare(b.created_at);
      return dir === "asc" ? cmp : -cmp;
    });
  }, [orders, sort, dir]);

  if (isLoading)
    return (
      <div className="p-6 tech-label text-center">Cargando pedidos…</div>
    );
  if (error)
    return (
      <div className="p-6 text-[#FF2A5F] text-center font-mono">
        {error instanceof Error ? error.message : String(error)}
      </div>
    );

  const headers = [
    "Folio",
    "Cliente",
    "Estado",
    "Fecha",
    "Total",
    "Material",
    "Luz",
    "Empaque",
    "Envío",
    "Comisiones",
    "Otros",
    "Ganancia",
    "Margen",
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row gap-4 items-end lg:items-center">
        <div className="flex items-baseline gap-2">
          <span className="tech-label">PEDIDOS</span>
          <span className="tech-data text-sm">{monthLabel(month)}</span>
        </div>
        <div className="ml-auto flex flex-col sm:flex-row gap-2">
          <button
            onClick={() =>
              csvExport(
                `pedidos-${month}.csv`,
                headers,
                sorted.map((o) => [
                  o.folio,
                  o.customer_name,
                  o.status,
                  o.created_at,
                  o.total,
                  o.costs.material,
                  o.costs.light,
                  o.costs.packaging,
                  o.costs.shipping,
                  o.costs.commissions,
                  o.costs.other,
                  o.profit,
                  o.margin,
                ]),
              )
            }
            className="btn-primary"
          >
            Exportar CSV
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
        <div className="relative">
          <label className="tech-label block mb-1">Mes</label>
          <input
            type="month"
            value={month}
            onChange={(e) => setMonth(e.target.value)}
            className="input-tech"
            style={{ colorScheme: "dark", maxWidth: "240px" }}
          />
        </div>
        <div className="relative">
          <label className="tech-label block mb-1">Filtrar</label>
          <input
            type="text"
            placeholder="Folio o cliente"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            className="input-tech"
          />
        </div>
        <div className="relative">
          <label className="tech-label block mb-1">Estado</label>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="select-tech"
          >
            <option value="">Todos los estados</option>
            {Object.keys(STATUS_ORDER).map((s) => (
              <option key={s} value={s}>
                {s.charAt(0).toUpperCase() + s.slice(1)}
              </option>
            ))}
          </select>
        </div>
        <div className="flex items-end">
          <button
            onClick={() => setDir(dir === "asc" ? "desc" : "asc")}
            className="px-3 py-2 border border-[#1E293B] rounded-none text-xs font-mono text-[#00FF87] bg-[#0A0E1C] hover:bg-[#00FF87]/10"
          >
            {dir === "asc" ? "↓" : "↑"}
          </button>
        </div>
      </div>

      <Card className="panel-highlight p-0">
        <CardHeader>
          <CardTitle className="flex items-baseline gap-2">
            <span className="tech-label text-[0.65rem]">{sorted.length} pedido(s)</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="table-tech">
              <thead>
                <tr>
                  <th
                    onClick={() => setSort("folio")}
                    className="cursor-pointer select-none"
                  >
                    Folio
                  </th>
                  <th>Cliente</th>
                  <th
                    onClick={() => setSort("total")}
                    className="cursor-pointer select-none text-right"
                  >
                    Total
                  </th>
                  <th
                    onClick={() => setSort("created")}
                    className="cursor-pointer select-none text-right"
                  >
                    Fecha
                  </th>
                  <th>Estado</th>
                  <th className="text-right">Ganancia</th>
                  <th className="text-right">Margen</th>
                </tr>
              </thead>
              <tbody>
                {sorted.map((o) => (
                  <tr key={o.id} data-testid={`finance-order-row-${o.id}`}>
                    <td className="font-mono font-bold" data-field-key="folio">
                      {o.folio}
                    </td>
                    <td data-field-key="customer_name">{o.customer_name}</td>
                    <td className="tech-data text-right font-medium" data-field-key="total">
                      <Money value={o.total} />
                    </td>
                    <td className="text-[#64748B] font-mono text-right" data-field-key="created_at">
                      {formatDateISO(o.created_at)}
                    </td>
                    <td data-field-key="status">
                      <Badge variant="default">{o.status}</Badge>
                    </td>
                    <td className="tech-data text-right font-medium" data-field-key="profit">
                      <Money value={o.profit} />
                    </td>
                    <td className="text-right" data-field-key="margin">
                      <Badge variant={o.margin >= 0 ? "success" : "danger"}>
                        {formatPercent(o.margin)}
                      </Badge>
                    </td>
                  </tr>
                ))}
                {sorted.length === 0 && (
                  <tr>
                    <td colSpan={7} className="p-6 text-center text-[#64748B] font-mono">
                      No hay pedidos en este periodo.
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

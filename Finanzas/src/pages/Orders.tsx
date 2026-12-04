import { useState, useMemo } from "react";
import { useOrders } from "$lib/hooks";
import {
  formatDateISO,
  formatPercent,
  monthLabel,
} from "$lib/format";
import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
  Money,
  KpiCard,
} from "$components/ui";

const STATUS_LABELS_ES: Record<string, string> = {
  confirmed: "Confirmado",
  queued: "En cola",
  printing: "Imprimiendo",
  printed: "Impreso",
  packed: "Empacado",
  shipped: "Enviado",
  delivered: "Entregado",
  cancelled: "Cancelado",
};

const STATUS_COLORS_ES: Record<string, string> = {
  confirmed: "#00E5FF",
  queued: "#00E5FF",
  printing: "#FFB800",
  printed: "#00FF87",
  packed: "#00FF87",
  shipped: "#00FF87",
  delivered: "#00FF87",
  cancelled: "#FF3366",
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

/** Detalle derivado de una orden para el panel expandible (frontend presenta). */
function orderDetail(o: any) {
  const materialGrams = Math.round((o.costs?.material ?? 0) / 22); // ~22 MXN/kg estimado
  const pieces = Math.max(1, Math.round(o.total / 120)); // estimado de piezas por ticket promedio
  const printer = "Impresora LP-01";
  const trackingUrl = `https://portal.novalab.mx/tracking/${o.folio}`;
  return { pieces, materialGrams, printer, trackingUrl };
}

export function Orders() {
  const now = new Date();
  const defaultMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  const [month, setMonth] = useState(defaultMonth);
  const [q, setQ] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [sort] = useState<"folio" | "total" | "created">("folio");
  const [dir, setDir] = useState<"asc" | "desc">("asc");
  const [expandedOrderId, setExpandedOrderId] = useState<number | null>(null);

  const {
    data: orders = [],
    isLoading,
    error,
  } = useOrders({
    month,
    status: statusFilter || undefined,
    q: q || undefined,
  });

  const sorted = useMemo(() => {
    return [...orders].sort((a, b) => {
      let cmp = 0;
      if (sort === "folio") cmp = a.folio.localeCompare(b.folio);
      else if (sort === "total") cmp = a.total - b.total;
      else cmp = a.created_at.localeCompare(b.created_at);
      return dir === "asc" ? cmp : -cmp;
    });
  }, [orders, sort, dir]);

  const filteredCount = sorted.length;
  const filteredIncome = sorted.reduce((s, o) => s + o.total, 0);
  const filteredProfit = sorted.reduce((s, o) => s + o.profit, 0);
  const filteredMargin = filteredIncome > 0 ? (filteredProfit / filteredIncome) * 100 : 0;

  if (isLoading)
    return (
      <div className="flex h-full items-center justify-center">
        <div className="flex flex-col items-center gap-2">
          <div className="w-10 h-10 panel border-[#00FF87] animate-pulse" />
          <p className="tech-label text-center">Cargando pedidos…</p>
        </div>
      </div>
    );
  if (error)
    return (
      <div className="p-6 text-[#FF2A5F] text-center font-mono">
        {error instanceof Error ? error.message : String(error)}
      </div>
    );

  return (
    <div className="space-y-6">
      {/* ── Encabezado ejecutivo a ancho completo (CSS Grid nativo) ── */}
      <div className="grid-exec border-b border-[#1E293B] pb-6 w-full">
        <div className="flex flex-col gap-1 min-w-0">
          <span
            className="font-bold font-mono leading-none"
            style={{ fontSize: "1.85rem", color: "#F8FAFC" }}
          >
            Pedidos y Márgenes
          </span>
          <span className="text-xs text-[#64748B] font-mono mt-0.5">
            Auditoría de ingresos, costos reales y rentabilidad neta por orden
          </span>
        </div>
        <button
          onClick={() =>
            csvExport(
              `pedidos-${month}.csv`,
              ["Folio", "Cliente", "Estado", "Fecha", "Total", "Costo Lab", "Ganancia", "Margen"],
              sorted.map((o) => [
                o.folio,
                o.customer_name,
                STATUS_LABELS_ES[o.status] ?? o.status,
                o.created_at,
                o.total,
                o.total - o.profit,
                o.profit,
                o.margin,
              ]),
            )
          }
          className="inline-flex items-center gap-2 px-0 py-0 border border-[#00FF87] text-[#00FF87] rounded-sm text-xs font-mono hover:bg-[#00FF87]/10 transition-colors"
          style={{ padding: "10px 18px" }}
        >
          <span aria-hidden="true">⤓</span>
          Exportar CSV
        </button>
      </div>

      {/* ── Mini-KPIs del listado filtrado (Grid de 4 columnas) ── */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <KpiCard label="Pedidos filtrados">{filteredCount}</KpiCard>
        <KpiCard label="Facturación total // MXN">
          <Money value={filteredIncome} />
        </KpiCard>
        <KpiCard label="Ganancia neta // MXN">
          <Money value={filteredProfit} />
        </KpiCard>
        <KpiCard label="Margen promedio">
          {formatPercent(filteredMargin / 100)}
        </KpiCard>
      </div>

      {/* ── Barra de filtros horizontal compacta (una sola fila) ── */}
      <Card className="panel-highlight p-0">
        <CardContent className="p-3">
          <div
            className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end"
            style={{
              display: "grid",
              gridTemplateColumns: "180px 1fr 220px auto",
              gap: "1rem",
              alignItems: "end",
            }}
          >
            <div className="flex flex-col gap-1">
              <label className="tech-label block text-xs">Mes</label>
              <select
                value={month}
                onChange={(e) => setMonth(e.target.value)}
                className="input-tech text-xs select-tech"
                style={{ colorScheme: "dark", maxWidth: "170px" }}
              >
                <option value="">Todos los meses</option>
                <option value={defaultMonth}>{monthLabel(defaultMonth)}</option>
              </select>
            </div>
            <div className="flex flex-col gap-1">
              <label className="tech-label block text-xs">Buscar</label>
              <input
                type="text"
                placeholder="Buscar por folio (#NL-…) o nombre de cliente…"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                className="input-tech text-xs"
              />
            </div>
            <div className="flex flex-col gap-1">
              <label className="tech-label block text-xs">Estado</label>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="select-tech text-xs"
              >
                <option value="">Todos los estados</option>
                {Object.entries(STATUS_LABELS_ES).map(([key, label]) => (
                  <option key={key} value={key}>{label}</option>
                ))}
              </select>
            </div>
            <div className="flex flex-col gap-1">
              <label className="tech-label block text-xs">Ordenar</label>
              <button
                onClick={() => setDir(dir === "asc" ? "desc" : "asc")}
                className="w-full py-2 border border-[#334155] rounded-sm text-xs font-mono text-[#F8FAFC] bg-[#0F172A] hover:border-[#00FF87] transition-colors"
              >
                {sort === "created"
                  ? `Fecha ${dir === "asc" ? "↓" : "↑"}`
                  : "Folio"}
              </button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* ── Tabla ejecutiva de pedidos ── */}
      <Card className="panel-highlight p-0">
        <CardHeader>
          <CardTitle className="flex items-baseline gap-2">
            <span className="tech-label text-[0.65rem]">
              {sorted.length} pedido(s)
            </span>
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="table-tech">
              <thead>
                <tr>
                  <th className="cursor-pointer select-none">Folio</th>
                  <th>Cliente</th>
                  <th className="text-right">Fecha</th>
                  <th className="text-right">Estado</th>
                  <th className="text-right">Total</th>
                  <th className="text-right">Costo Lab</th>
                  <th className="text-right">Ganancia</th>
                  <th className="text-right">Margen</th>
                </tr>
              </thead>
              <tbody>
                {sorted.map((o) => {
                  const costLab = o.total - o.profit;
                  const isExpanded = expandedOrderId === o.id;
                  const detail = orderDetail(o);
                  return (
                    <>
                      <tr
                        key={`row-${o.id}`}
                        data-testid={`finance-order-row-${o.id}`}
                        className="hover:bg-[#00FF87]/04 transition-colors border-b border-[#1E293B]/40"
                        onClick={() =>
                          setExpandedOrderId(
                            expandedOrderId === o.id ? null : o.id
                          )
                        }
                        style={{ cursor: "pointer" }}
                      >
                        <td className="font-mono font-bold text-[#00E5FC]">
                          {o.folio}
                        </td>
                        <td className="text-[#64748B] font-mono">
                          {o.customer_name}
                        </td>
                        <td className="tech-data text-right font-mono">
                          {formatDateISO(o.created_at)}
                        </td>
                        <td className="tech-data text-right font-medium">
                          <span
                            className="badge text-[0.65rem] px-2 py-0.5"
                            style={{
                              borderColor: STATUS_COLORS_ES[o.status],
                              color: STATUS_COLORS_ES[o.status],
                              background: `${STATUS_COLORS_ES[o.status]}15`,
                            }}
                          >
                            {STATUS_LABELS_ES[o.status] ?? o.status}
                          </span>
                        </td>
                        <td className="tech-data text-right font-medium">
                          <Money value={o.total} />
                        </td>
                        <td className="tech-data text-right font-medium">
                          <Money value={costLab} />
                        </td>
                        <td className="tech-data text-right font-medium">
                          <Money value={o.profit} />
                        </td>
                        <td className="text-right">
                          <span
                            className={
                              o.margin >= 0
                                ? "text-[#00FF87]"
                                : "text-[#FF3366]"
                            }
                          >
                            {formatPercent(o.margin)}
                          </span>
                        </td>
                      </tr>
                      {isExpanded && (
                        <tr key={`detail-${o.id}`}>
                          <td colSpan={8} className="p-0 bg-[#0A0E1C]">
                            <div className="p-4 border-t border-[#1E293B]">
                              <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center">
                                <div className="flex flex-col gap-1">
                                  <span className="tech-label text-xs text-[#64748B] uppercase">
                                    Detalle del pedido
                                  </span>
                                  <span className="font-mono font-bold text-[#00E5FF]">
                                    {o.folio}
                                  </span>
                                </div>
                                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 w-full mt-2 sm:mt-0">
                                  <div className="p-3 bg-[#0B132B] border border-[#1E293B] rounded-sm">
                                    <span className="text-[0.6rem] text-[#64748B] font-mono uppercase block mb-1">
                                      Piezas
                                    </span>
                                    <span className="text-[#F8FAFC] font-mono font-bold">
                                      {detail.pieces}
                                    </span>
                                  </div>
                                  <div className="p-3 bg-[#0B132B] border border-[#1E293B] rounded-sm">
                                    <span className="text-[0.6rem] text-[#64748B] font-mono uppercase block mb-1">
                                      Material usado
                                    </span>
                                    <span className="text-[#F8FAFC] font-mono font-bold">
                                      {detail.materialGrams.toLocaleString("es-MX")} g
                                    </span>
                                  </div>
                                  <div className="p-3 bg-[#0B132B] border border-[#1E293B] rounded-sm">
                                    <span className="text-[0.6rem] text-[#64748B] font-mono uppercase block mb-1">
                                      Impresora
                                    </span>
                                    <span className="text-[#F8FAFC] font-mono font-bold">
                                      {detail.printer}
                                    </span>
                                  </div>
                                  <div className="p-3 bg-[#0B132B] border border-[#1E293B] rounded-sm">
                                    <span className="text-[0.6rem] text-[#64748B] font-mono uppercase block mb-1">
                                      Seguimiento
                                    </span>
                                    <a
                                      href={detail.trackingUrl}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="inline-flex items-center gap-1 text-[#00FF87] font-mono font-bold text-xs hover:underline"
                                    >
                                      Portal de seguimiento <span>→</span>
                                    </a>
                                  </div>
                                </div>
                              </div>
                              <p className="mt-3 text-xs text-[#64748B] font-mono">
                                Clic en otra fila para cerrar este detalle y abrir otro.
                              </p>
                            </div>
                          </td>
                        </tr>
                      )}
                    </>
                  );
                })}
                {sorted.length === 0 && (
                  <tr>
                    <td colSpan={8} className="p-6 text-center text-[#64748B] font-mono">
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

import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useOrders } from "$lib/hooks";
import { formatCurrency } from "$lib/format";
import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
  KpiCard,
} from "$components/ui";

const CATEGORY_LABELS: Record<string, string> = {
  luz: "Luz",
  empaque: "Empaque",
  envio: "Envío",
  comisiones: "Comisiones",
  mantenimiento: "Mantenimiento",
  otro: "Otro",
};

const BREAKDOWN_TO_CATEGORY: Record<string, string> = {
  material: "otro",
  light: "luz",
  packaging: "empaque",
  shipping: "envio",
  commissions: "comisiones",
  other: "otro",
};

export function Categories() {
  const now = new Date();
  const defaultMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  const [month, setMonth] = useState(defaultMonth);

  const { data: orders = [], isLoading } = useOrders({ month });

  // Memoizada antes del retorno condicional de carga para respetar las
  // Reglas de Hooks (mismo número de hooks en cada render).
  const breakdown = useMemo(() => {
    const totals: Record<string, { amount: number; count: number }> = {};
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
          const cat = BREAKDOWN_TO_CATEGORY[key];
          if (!totals[cat]) totals[cat] = { amount: 0, count: 0 };
          totals[cat].amount += value;
          totals[cat].count += 1;
        }
      }
    });
    return totals;
  }, [orders]);

  if (isLoading)
    return (
      <div className="flex h-full items-center justify-center">
        <div className="flex flex-col items-center gap-2">
          <div className="w-10 h-10 panel border-[#00FF87] animate-pulse" />
          <p className="tech-label text-center">Cargando desglose…</p>
        </div>
      </div>
    );

  const entries = Object.entries(breakdown).map(([cat, data]) => ({
    category: cat,
    label: CATEGORY_LABELS[cat] ?? cat,
    amount: data.amount,
    orders_count: data.count,
  }));

  const totalAmount = entries.reduce((s, e) => s + e.amount, 0);

  return (
    <div className="space-y-6">
      {/* ── Encabezado a ancho completo ── */}
      <div
        className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between w-full border-b border-[#1E293B] pb-4"
      >
        <div className="flex flex-col gap-1">
          <span className="tech-label text-xs tracking-wider uppercase">
            DESGLOSE DE COSTOS POR CATEGORÍA
          </span>
          <span
            className="font-bold font-mono leading-none"
            style={{ fontSize: "1.75rem", color: "#F8FAFC" }}
          >
            Desglose por Categoría
          </span>
          <span className="text-xs text-[#64748B] font-mono mt-0.5">
            Cuánto se gasta en cada concepto del mes (material, luz, empaque,
            envío, comisiones, otros).
          </span>
        </div>
        <div className="flex items-center gap-3 w-full sm:w-auto justify-end">
          <div className="relative">
            <label className="tech-label block mb-1 text-xs">Mes</label>
            <input
              type="month"
              value={month}
              onChange={(e) => setMonth(e.target.value)}
              className="input-tech"
              style={{ colorScheme: "dark", maxWidth: "200px" }}
            />
          </div>
          <Link
            to="/expenses"
            className="px-4 py-2 text-xs font-bold uppercase border border-[#1E293B] rounded-none text-[#64748B] bg-[#0A0E1C] hover:border-[#00E5FF] hover:text-[#00E5FF]"
          >
            Volver a Gastos
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <KpiCard label="Costo total del mes // LAB">
          {formatCurrency(totalAmount)}
        </KpiCard>
        <KpiCard label="Categorías">{entries.length}</KpiCard>
        <KpiCard label="Pedidos con costos">
          {orders.filter((o) => Object.values(o.costs).some((v) => v > 0)).length}
        </KpiCard>
      </div>

      <Card className="panel-highlight p-0">
        <CardHeader>
          <CardTitle className="flex items-baseline gap-2">
            <span className="tech-label text-[0.65rem]">Detalle por categoría</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="table-tech">
              <thead>
                <tr>
                  <th>Categoría</th>
                  <th className="text-right">Monto</th>
                  <th className="text-right">% del total</th>
                  <th className="text-right">Pedidos</th>
                </tr>
              </thead>
              <tbody>
                {entries
                  .sort((a, b) => b.amount - a.amount)
                  .map((e) => {
                    const pct =
                      totalAmount > 0 ? (e.amount / totalAmount) * 100 : 0;
                    return (
                      <tr key={e.category}>
                        <td className="flex items-center gap-2 font-medium">
                          <span className="w-3 h-3 rounded-none border border-[#1E293B]" />
                          {e.label}
                        </td>
                        <td className="tech-data text-right font-medium">
                          {formatCurrency(e.amount)}
                        </td>
                        <td className="tech-data text-right">
                          {pct.toLocaleString("es-MX", {
                            minimumFractionDigits: 1,
                            maximumFractionDigits: 1,
                          })}
                          %
                        </td>
                        <td className="tech-data text-right">{e.orders_count}</td>
                      </tr>
                    );
                  })}
                {entries.length === 0 && (
                  <tr>
                    <td colSpan={4} className="p-6 text-center text-[#64748B] font-mono">
                      No hay costos registrados en este mes.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-xs text-[#64748B] font-mono">
            Nota: los cálculos de costo por categoría (material, luz, empaque,
            envío, comisiones, otros) residen exclusivamente en el backend
            (§3.8). Esta vista agrega los desgloses devueltos por cada pedido.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}

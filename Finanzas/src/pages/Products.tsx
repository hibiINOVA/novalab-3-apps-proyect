import { useMemo } from "react";
import { useProducts } from "$lib/hooks";
import { formatPercent } from "$lib/format";
import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
  Badge,
  Money,
} from "$components/ui";

export function Products() {
  const { data: products = [], isLoading } = useProducts();

  // Memoizada antes del retorno condicional de carga para respetar las
  // Reglas de Hooks (mismo número de hooks en cada render).
  const sorted = useMemo(
    () => [...products].sort((a, b) => b.margin - a.margin),
    [products],
  );

  if (isLoading)
    return (
      <div className="flex h-full items-center justify-center">
        <div className="flex flex-col items-center gap-2">
          <div className="w-10 h-10 panel border-[#00FF87] animate-pulse" />
          <p className="tech-label text-center">Cargando productos…</p>
        </div>
      </div>
    );

  return (
    <div className="space-y-6">
      {/* ── Encabezado ejecutivo a ancho completo (CSS Grid nativo) ── */}
      <div className="grid-exec border-b border-[#1E293B] pb-6 w-full">
        <div className="flex flex-col gap-1 min-w-0">
          <span className="font-bold font-mono leading-none" style={{ fontSize: "1.85rem", color: "#F8FAFC" }}>
            Productos y Rentabilidad
          </span>
          <span className="text-xs text-[#64748B] font-mono mt-0.5">
            Cuáles dejan más y menos margen por producto (F-07)
          </span>
        </div>
      </div>

      <Card className="panel-highlight p-0">
        <CardHeader>
          <CardTitle className="flex items-baseline gap-2">
            <span className="tech-label text-[0.65rem]">{sorted.length} producto(s)</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="table-tech">
              <thead>
                <tr>
                  <th>Producto</th>
                  <th className="text-right">Pedidos</th>
                  <th className="text-right">Ingresos</th>
                  <th className="text-right">Costos</th>
                  <th className="text-right">Ganancia</th>
                  <th className="text-right">Margen</th>
                </tr>
              </thead>
              <tbody>
                {sorted.map((p) => (
                  <tr key={p.product_id}>
                    <td className="font-medium">{p.product_name}</td>
                    <td className="tech-data text-right font-medium">{p.orders_count}</td>
                    <td className="tech-data text-right font-medium">
                      <Money value={p.income} />
                    </td>
                    <td className="tech-data text-right">
                      <Money value={p.costs} />
                    </td>
                    <td className="tech-data text-right font-medium">
                      <Money value={p.profit} />
                    </td>
                    <td className="text-right">
                      <Badge variant={p.margin >= 0 ? "success" : "danger"}>
                        {formatPercent(p.margin)}
                      </Badge>
                    </td>
                  </tr>
                ))}
                {sorted.length === 0 && (
                  <tr>
                    <td colSpan={6} className="p-6 text-center text-[#64748B] font-mono">
                      No hay datos de productos.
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

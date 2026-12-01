import { useState } from "react";
import {
  useExpenses,
  useCreateExpense,
  useUpdateExpense,
  useDeleteExpense,
} from "$lib/hooks";
import { formatDateISO } from "$lib/format";
import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
  Badge,
  Money,
  SectionTitle,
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

export function Expenses() {
  const now = new Date();
  const defaultMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  const [month, setMonth] = useState(defaultMonth);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<{ id: number } | null>(null);
  const [date, setDate] = useState("");
  const [category, setCategory] = useState<
    "luz" | "empaque" | "envio" | "comisiones" | "mantenimiento" | "otro"
  >("otro");
  const [amount, setAmount] = useState("");
  const [orderId, setOrderId] = useState("");

  const { data: expenses = [], isLoading } = useExpenses(month);
  const create = useCreateExpense();
  const update = useUpdateExpense();
  const remove = useDeleteExpense();

  const total = expenses.reduce((s, e) => s + e.amount, 0);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const body = {
      date,
      category,
      amount: parseFloat(amount),
      order_id: orderId ? parseInt(orderId, 10) : undefined,
    };
    if (editing) {
      update.mutate({ id: editing.id, body });
    } else {
      create.mutate(body);
    }
    setOpen(false);
    setEditing(null);
    setDate("");
    setAmount("");
    setOrderId("");
  };

  const categories: { value: string; label: string }[] = [
    { value: "luz", label: "Luz" },
    { value: "empaque", label: "Empaque" },
    { value: "envio", label: "Envío" },
    { value: "comisiones", label: "Comisiones" },
    { value: "mantenimiento", label: "Mantenimiento" },
    { value: "otro", label: "Otro" },
  ];

  if (isLoading)
    return (
      <div className="flex h-full items-center justify-center">
        <div className="flex flex-col items-center gap-2">
          <div className="w-10 h-10 panel border-[#00FF87] animate-pulse" />
          <p className="tech-label text-center">Cargando gastos…</p>
        </div>
      </div>
    );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row gap-3 items-end sm:items-center justify-between">
        <div className="flex items-baseline gap-2">
          <span className="tech-label">GASTOS</span>
          <span className="tech-data text-sm">Alta, edición y baja con categorías (F-09)</span>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => {
              setEditing(null);
              setDate("");
              setCategory("otro");
              setAmount("");
              setOrderId("");
              setOpen(true);
            }}
            className="btn-primary"
          >
            Nuevo gasto
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="relative">
          <label className="tech-label block mb-1">Mes</label>
          <input
            type="month"
            value={month}
            onChange={(e) => setMonth(e.target.value)}
            className="input-tech"
          />
        </div>
        <KpiCard label="TOTAL DEL MES // LAB">
          <Money value={total} />
        </KpiCard>
      </div>

      <Card className="panel-highlight p-0">
        <CardHeader>
          <CardTitle className="flex items-baseline gap-2">
            <span className="tech-label text-[0.65rem]">{expenses.length} gasto(s)</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="table-tech">
              <thead>
                <tr>
                  <th>Fecha</th>
                  <th>Categoría</th>
                  <th className="text-right">Monto</th>
                  <th className="text-right">Pedido</th>
                  <th className="text-right">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {expenses.map((e) => (
                  <tr key={e.id}>
                    <td className="font-mono text-right">{formatDateISO(e.date)}</td>
                    <td>
                      <Badge variant="muted">
                        {CATEGORY_LABELS[e.category]}
                      </Badge>
                    </td>
                    <td className="tech-data text-right font-medium">
                      <Money value={e.amount} />
                    </td>
                    <td className="text-right font-mono">
                      {e.order_folio ?? "—"}
                    </td>
                    <td className="text-right">
                      <button
                        onClick={() => {
                          setEditing({ id: e.id });
                          setDate(e.date);
                          setCategory(e.category);
                          setAmount(e.amount.toString());
                          setOrderId(e.order_id?.toString() ?? "");
                          setOpen(true);
                        }}
                        className="text-[#00FF87] text-xs font-mono underline decoration-[#00FF87]/40 hover:decoration-[#00FF87]"
                      >
                        Editar
                      </button>
                      <button
                        onClick={() => remove.mutate(e.id)}
                        className="ml-2 text-[#FF2A5F] text-xs font-mono underline decoration-[#FF2A5F]/40 hover:decoration-[#FF2A5F]"
                      >
                        Eliminar
                      </button>
                    </td>
                  </tr>
                ))}
                {expenses.length === 0 && (
                  <tr>
                    <td colSpan={5} className="p-6 text-center text-[#64748B] font-mono">
                      No hay gastos registrados en este mes.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {open && (
        <div
          className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4"
          onClick={() => setOpen(false)}
        >
          <Card className="w-full max-w-md panel p-5" onClick={(e) => e.stopPropagation()}>
            <CardHeader>
              <CardTitle className="flex items-baseline gap-2">
                <span className="tech-label">{editing ? "Editar gasto" : "Nuevo gasto"}</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <form onSubmit={handleSave}>
              <div>
                <label className="tech-label block">Fecha</label>
                <input
                  type="date"
                  required
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="input-tech"
                />
              </div>
              <div>
                <label className="tech-label block">Categoría</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as any)}
                  className="select-tech"
                >
                  {categories.map((c) => (
                    <option key={c.value} value={c.value}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="tech-label block">Monto</label>
                <input
                  type="number"
                  step="0.01"
                  required
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="input-tech"
                />
              </div>
              <div>
                <label className="tech-label block">Pedido (opcional, ID)</label>
                <input
                  type="number"
                  value={orderId}
                  onChange={(e) => setOrderId(e.target.value)}
                  className="input-tech"
                  placeholder="ID del pedido"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="px-4 py-2 border border-[#1E293B] rounded-none text-xs font-mono text-[#64748B] bg-[#0A0E1C] hover:bg-[#1E293B]"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={create.isPending || update.isPending}
                  className="btn-primary"
                >
                  Guardar
                </button>
              </div>
            </form>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}

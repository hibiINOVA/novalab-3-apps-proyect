import { useState } from "react";
import { useGoal, useUpdateGoal } from "$lib/hooks";
import { formatCurrency } from "$lib/format";
import {
  Card,
  Money,
  SectionTitle,
} from "$components/ui";

export function Settings() {
  const now = new Date();
  const defaultMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  const month = defaultMonth;
  const [goalAmount, setGoalAmount] = useState("");
  const [tariff, setTariff] = useState("");

  const { data: goal } = useGoal(month);
  const { mutate: updateGoal, isPending: saving } = useUpdateGoal();

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const body: Record<string, number> = {};
    if (goalAmount !== "") body.goal_amount = parseFloat(goalAmount);
    if (tariff !== "") body.tariff_kwh = parseFloat(tariff);
    updateGoal({ month, body });
    setGoalAmount("");
    setTariff("");
  };

  return (
    <div className="space-y-6">
      {/* ── Encabezado ejecutivo a ancho completo (CSS Grid nativo) ── */}
      <div className="grid-exec border-b border-[#1E293B] pb-6 w-full">
        <div className="flex flex-col gap-1 min-w-0">
          <span className="font-bold font-mono leading-none" style={{ fontSize: "1.85rem", color: "#F8FAFC" }}>
            Configuración Fiscal
          </span>
          <span className="text-xs text-[#64748B] font-mono mt-0.5">
            Meta mensual y tarifa de luz (F-10)
          </span>
        </div>
      </div>

      <Card className="panel-highlight p-5 space-y-4">
        <SectionTitle>META MENSUAL ({month})</SectionTitle>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="flex flex-col">
            <label className="tech-label block">Meta de ganancia</label>
            <div className="flex items-end gap-1">
              <span className="text-[#64748B] text-xs font-mono">$</span>
              <input
                type="number"
                step="0.01"
                defaultValue={goal?.goal_amount?.toString() ?? ""}
                value={goalAmount}
                onChange={(e) => setGoalAmount(e.target.value)}
                className="input-tech font-semibold tabular-nums"
              />
            </div>
          </div>
          <div className="flex flex-col">
            <label className="tech-label block">Tarifa de luz (kWh)</label>
            <div className="flex items-end gap-1">
              <span className="text-[#64748B] text-xs font-mono">$</span>
              <input
                type="number"
                step="0.01"
                defaultValue={goal?.tariff_kwh?.toString() ?? ""}
                value={tariff}
                onChange={(e) => setTariff(e.target.value)}
                className="input-tech font-semibold tabular-nums"
              />
            </div>
          </div>
          <div className="flex items-end">
            <button
              onClick={handleSave}
              disabled={saving}
              className="btn-primary"
            >
              Guardar
            </button>
          </div>
        </div>

        {goal && (
          <div className="pt-3 border-t border-[#1E293B]">
            <div className="flex justify-between text-xs text-[#64748B] font-mono mb-1">
              <span>Meta configurada</span>
              <span><Money value={goal.goal_amount} /></span>
            </div>
            <div className="flex justify-between text-xs text-[#64748B] font-mono">
              <span>Tarifa de luz</span>
              <span>{formatCurrency(goal.tariff_kwh)} / kWh</span>
            </div>
          </div>
        )}
        {saving && <p className="tech-label text-center">Guardando…</p>}
      </Card>

      <Card className="panel p-5">
        <SectionTitle>Nota técnica</SectionTitle>
        <p className="text-xs text-[#64748B] font-mono leading-relaxed">
          Los cálculos de finanzas (material, luz, ganancia, margen, variación,
          costo de fallas) residen exclusivamente en el backend (§3.8). Esta app
          solo presenta lo que devuelve la API.
        </p>
      </Card>
    </div>
  );
}

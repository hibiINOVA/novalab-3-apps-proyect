import { useState, useEffect, useRef } from "react";
import { useGoal, useSummary, useUpdateGoal } from "$lib/hooks";
import { formatCurrency } from "$lib/format";
import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
} from "$components/ui";

const CONSUMPTION_KW = 0.15; // 150 W promedio de consumo de impresora

export function Settings() {
  const now = new Date();
  const defaultMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  const [month, setMonth] = useState(defaultMonth);
  const [goalAmount, setGoalAmount] = useState("");
  const [tariff, setTariff] = useState("");
  const [saved, setSaved] = useState(false);

  const goalDirtyRef = useRef(false);
  const tariffDirtyRef = useRef(false);
  const prevSavingRef = useRef(false);

  const { data: goal } = useGoal(month);
  const { data: summary } = useSummary(month);
  const { mutate: updateGoal, isPending: saving } = useUpdateGoal();

  // ── Precarga automática de valores al cambiar de mes / cargar ──
  useEffect(() => {
    goalDirtyRef.current = false;
    tariffDirtyRef.current = false;
    if (goal) {
      setGoalAmount(goal.goal_amount.toString());
      setTariff(goal.tariff_kwh.toString());
    }
  }, [goal, month]);

  // ── Toast de confirmación al guardar ──
  useEffect(() => {
    const wasSaving = prevSavingRef.current;
    prevSavingRef.current = saving;
    if (wasSaving && !saving) {
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    }
  }, [saving]);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const body: Record<string, number> = {};
    if (goalAmount !== "") body.goal_amount = parseFloat(goalAmount);
    if (tariff !== "") body.tariff_kwh = parseFloat(tariff);
    updateGoal({ month, body });
    // No se borran los inputs tras guardar: se conservan los valores precargados.
  };

  const tariffNum = parseFloat(tariff) || 0;
  const hourlyCost = tariffNum * CONSUMPTION_KW;

  const reached = summary?.goal_reached ?? 0;
  const goalTotal = goal?.goal_amount ?? 0;
  const pctReached = goalTotal > 0 ? (reached / goalTotal) * 100 : 0;

  return (
    <div className="space-y-6">
      {/* ── Encabezado ejecutivo a ancho completo (CSS Grid nativo) ── */}
      <div className="grid-exec border-b border-[#1E293B] pb-6 w-full">
        <div className="flex flex-col gap-1 min-w-0">
          <span
            className="font-bold font-mono leading-none"
            style={{ fontSize: "1.85rem", color: "#F8FAFC" }}
          >
            Configuración Fiscal y Operativa
          </span>
          <span className="text-xs text-[#64748B] font-mono mt-0.5">
            Define la meta mensual de ganancia y los parámetros energéticos
            para el cálculo automático de costos del taller
          </span>
        </div>
        <div className="flex flex-col items-end gap-1">
          <label className="tech-label block text-xs">Mes a configurar</label>
          <input
            type="month"
            value={month}
            onChange={(e) => setMonth(e.target.value)}
            className="input-tech text-xs"
            style={{ colorScheme: "dark", width: "170px" }}
          />
        </div>
      </div>

      {/* ── Tarjetas resumen superiores (Grid de 2 columnas) ── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Tarjeta 1 — Meta Mensual Activa */}
        <Card className="panel-highlight p-0">
          <CardHeader>
            <CardTitle className="flex items-baseline gap-2">
              <span className="tech-label text-[0.65rem]">
                Meta Mensual Activa
              </span>
            </CardTitle>
          </CardHeader>
          <CardContent className="p-5">
            <div className="flex items-baseline gap-2 mb-3">
              <span
                className="font-mono font-bold text-[#00FF87] text-[2rem] leading-none"
              >
                {formatCurrency(goalTotal)}
              </span>
              <span className="text-xs text-[#64748B] font-mono">MXN</span>
            </div>
            <div className="flex items-baseline gap-1 mb-3">
              <span className="font-mono text-sm">{formatCurrency(reached)}</span>
              <span className="text-xs text-[#64748B] font-mono">
                acumulado · {pctReached.toFixed(0)}% de meta
              </span>
            </div>
            <div
              className="w-full h-1.5 bg-[#0A0E1C] border border-[#1E293B] rounded-none overflow-hidden relative mb-2"
            >
              <div
                className="h-full"
                style={{
                  background: `linear-gradient(90deg, #00FF87 0%, #00FF8788 100%)`,
                  width: `${Math.min(100, Math.max(0, pctReached))}%`,
                  boxShadow: `0 0 14px rgba(0,255,135,0.6)`,
                }}
              />
            </div>
            <span className="text-tiny text-[#64748B] font-mono">
              Avance del mes seleccionado ({month})
            </span>
          </CardContent>
        </Card>

        {/* Tarjeta 2 — Tarifa Eléctrica Configurada */}
        <Card className="panel-highlight p-0">
          <CardHeader>
            <CardTitle className="flex items-baseline gap-2">
              <span className="tech-label text-[0.65rem]">
                Tarifa Eléctrica Configurada
              </span>
            </CardTitle>
          </CardHeader>
          <CardContent className="p-5">
            <div className="flex items-baseline gap-2 mb-3">
              <span
                className="font-mono font-bold text-[#00E5FF] text-[2rem] leading-none"
              >
                {formatCurrency(tariffNum)}
              </span>
              <span className="text-xs text-[#64748B] font-mono">/ kWh</span>
            </div>
            <div className="flex items-baseline gap-1 mb-3">
              <span className="font-mono text-sm">{formatCurrency(hourlyCost)}</span>
              <span className="text-xs text-[#64748B] font-mono">
                estimado / hora de impresión (150 W)
              </span>
            </div>
            <div className="p-3 bg-[#0A0E1C] border border-[#1E293B] rounded-sm">
              <span className="text-[0.6rem] text-[#64748B] font-mono uppercase block mb-1">
                Consumo referencia
              </span>
              <span className="text-[#F8FAFC] font-mono font-bold">
                {CONSUMPTION_KW * 1000} W
              </span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* ── Formulario limpio en 2 columnas ── */}
      <Card className="panel-highlight p-0">
        <CardHeader>
          <CardTitle className="flex items-baseline gap-2">
            <span className="tech-label text-[0.65rem]">
              Parámetros del mes ({month})
            </span>
          </CardTitle>
        </CardHeader>
        <CardContent className="p-5">
          {saved && (
            <div
              className="mb-4 p-3 rounded-sm bg-[#00FF87]/08 border border-[#00FF87]/30 flex items-center gap-2"
            >
              <span className="text-[#00FF87] font-mono font-bold text-xs">✔</span>
              <span className="text-xs text-[#00FF87] font-mono">
                Configuración guardada correctamente.
              </span>
            </div>
          )}
          <form onSubmit={handleSave} className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-end">
            <div className="flex flex-col gap-2">
              <label className="tech-label block text-xs">Meta de ganancia</label>
              <div className="flex items-center gap-1">
                <span className="text-[#64748B] text-xs font-mono">$</span>
                <input
                  type="number"
                  step="0.01"
                  value={goalAmount}
                  onChange={(e) => {
                    goalDirtyRef.current = true;
                    setGoalAmount(e.target.value);
                  }}
                  className="input-tech font-semibold tabular-nums flex-1"
                  placeholder="0.00"
                />
                <span className="text-[#64748B] text-xs font-mono">MXN</span>
              </div>
            </div>
            <div className="flex flex-col gap-2">
              <label className="tech-label block text-xs">Tarifa de luz (kWh)</label>
              <div className="flex items-center gap-1">
                <span className="text-[#64748B] text-xs font-mono">$</span>
                <input
                  type="number"
                  step="0.01"
                  value={tariff}
                  onChange={(e) => {
                    tariffDirtyRef.current = true;
                    setTariff(e.target.value);
                  }}
                  className="input-tech font-semibold tabular-nums flex-1"
                  placeholder="0.00"
                />
                <span className="text-[#64748B] text-xs font-mono">MXN por kWh</span>
              </div>
            </div>
            <div className="flex items-end justify-end">
              <button
                type="submit"
                disabled={saving}
                className="px-6 py-3 bg-[#00FF87] text-[#0B132B] font-mono font-bold text-xs uppercase border-none rounded-sm hover:bg-[#00FF87]/90 transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {saving ? "Guardando…" : "Guardar Configuración"}
              </button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* ── Guía rápida de cálculo operativo ── */}
      <Card className="panel p-5">
        <CardHeader>
          <CardTitle className="flex items-baseline gap-2">
            <span className="tech-label text-[0.65rem]">
              ¿Cómo impactan estos parámetros en tus márgenes?
            </span>
          </CardTitle>
        </CardHeader>
        <CardContent className="p-4 space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-3 bg-[#0A0E1C] border border-[#1E293B] rounded-sm">
              <span className="text-[0.6rem] text-[#00E5FF] font-mono uppercase block mb-1">
                Tarifa de luz
              </span>
              <p className="text-xs text-[#64748B] font-mono leading-relaxed">
                El costo eléctrico de cada orden se calcula como{" "}
                <span className="text-[#F8FAFC] font-mono">
                  horas impresas × {CONSUMPTION_KW} kW × tarifa kWh
                </span>
                . Cambiar esta tarifa actualiza automáticamente el costo real
                y la ganancia neta de los pedidos del taller.
              </p>
            </div>
            <div className="p-3 bg-[#0A0E1C] border border-[#1E293B] rounded-sm">
              <span className="text-[0.6rem] text-[#00FF87] font-mono uppercase block mb-1">
                Meta mensual
              </span>
              <p className="text-xs text-[#64748B] font-mono leading-relaxed">
                La meta de ganancia alimenta el indicador de avance y el cierre
                estimado del <span className="text-[#F8FAFC] font-mono">Resumen
                Ejecutivo</span>, permitiéndote ver si el taller está en ritmo
                de cumplir su objetivo de rentabilidad al cierre del mes.
              </p>
            </div>
          </div>
          <p className="text-[0.6rem] text-[#64748B] font-mono mt-2">
            Los cálculos de finanzas (material, luz, ganancia, margen,
            variación, costo de fallas) residen exclusivamente en el backend
            (§3.8). Esta app solo presenta y permite configurar los parámetros
            que el backend utiliza.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}

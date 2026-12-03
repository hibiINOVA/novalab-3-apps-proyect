import { useState } from "react";
import { formatCurrency } from "$lib/format";
import { useInsights } from "$lib/hooks";
import type { PeriodRange } from "$lib/types";

const PERIODS: { value: PeriodRange; label: string }[] = [
  { value: "current_month", label: "Este mes" },
  { value: "previous_month", label: "Mes anterior" },
  { value: "last30", label: "Últimos 30 días" },
  { value: "last90", label: "Últimos 90 días" },
  { value: "ytd", label: "Todo el año" },
  { value: "all", label: "Histórico" },
];

function monthRange(range: PeriodRange): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = now.getMonth() + 1;
  switch (range) {
    case "current_month":
      return `${y}-${String(m).padStart(2, "0")}`;
    case "previous_month": {
      const pm = m === 1 ? 12 : m - 1;
      const py = m === 1 ? y - 1 : y;
      return `${py}-${String(pm).padStart(2, "0")}`;
    }
    case "last30": {
      const d = new Date(Date.now() - 29 * 24 * 60 * 60 * 1000);
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    }
    case "last90": {
      const d = new Date(Date.now() - 89 * 24 * 60 * 60 * 1000);
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    }
    case "ytd":
      return `${y}-01`;
    case "all":
      return `${y}-01`;
    default:
      return `${y}-${String(m).padStart(2, "0")}`;
  }
}

export interface PeriodSelectorProps {
  onChange: (range: PeriodRange, month: string) => void;
  initial?: PeriodRange;
}

export function PeriodSelector({ onChange, initial = "current_month" }: PeriodSelectorProps) {
  const [range, setRange] = useState<PeriodRange>(initial);
  const [month, setMonth] = useState(monthRange(initial));

  const handleSelect = (r: PeriodRange) => {
    setRange(r);
    const m = monthRange(r);
    setMonth(m);
    onChange(r, m);
  };

  return (
    <div className="period-selector panel p-0 overflow-hidden">
      <div className="panel-header border-b border-[#1E293B]">
        <span className="tech-label">PERÍODO DE ANÁLISIS</span>
      </div>
      <div className="panel-body p-3">
        <div className="flex flex-wrap gap-1" role="radiogroup" aria-label="Rango de fechas">
          {PERIODS.map((p) => {
            const active = range === p.value;
            return (
              <button
                key={p.value}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => handleSelect(p.value)}
                className={`period-btn font-mono text-xs uppercase border rounded-none px-3 py-1.5 transition-all-smooth ${
                  active
                    ? "bg-[#00FF87]/10 border-[#00FF87] text-[#00FF87] shadow-neon"
                    : "border-[#1E293B] text-[#64748B] bg-[#0A0E1C] hover:border-[#00E5FF]/50 hover:text-[#00E5FF]"
                }`}
              >
                {p.label}
              </button>
            );
          })}
        </div>
        <div className="mt-3 flex items-end gap-2">
          <span className="tech-label text-smaller">Mes base</span>
          <input
            type="month"
            value={month}
            onChange={(e) => {
              const m = e.target.value;
              if (!m) return;
              setMonth(m);
              // Map arbitrary month back to closest range
              setRange("current_month");
              onChange("current_month", m);
            }}
            className="input-tech text-xs"
            style={{ width: "160px" }}
          />
          <span className="text-tiny text-[#64748B] font-mono ml-1">
            Mes de referencia
          </span>
        </div>
      </div>
    </div>
  );}
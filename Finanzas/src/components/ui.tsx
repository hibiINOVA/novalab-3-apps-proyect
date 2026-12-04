import { formatCurrency } from "$lib/format";

/* ── Tarjeta / contenedor con children ── */
export function Card({
  className,
  children,
  onClick,
  ...props
}: {
  className?: string;
  children: React.ReactNode;
  onClick?: React.MouseEventHandler<HTMLDivElement>;
} & React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={`panel ${className ?? ""}`}
      onClick={onClick}
      {...props}
    >
      {children}
    </div>
  );
}

export function CardHeader({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={`panel-header ${className ?? ""}`}>
      {children}
    </div>
  );
}

export function CardTitle({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <h3 className={`panel-title ${className ?? ""}`}>{children}</h3>
  );
}

export function CardContent({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return <div className={`panel-body ${className ?? ""}`}>{children}</div>;
}

/* ── Badge ── */
export function Badge({
  className,
  children,
  variant = "default",
}: {
  className?: string;
  children: React.ReactNode;
  variant?: "default" | "success" | "warning" | "danger" | "muted";
}) {
  const base = "badge";
  const styles: Record<string, string> = {
    default: "badge-ok",
    success: "badge-ok",
    warning: "badge-warn",
    danger: "badge-danger",
    muted: "badge-cyan",
  };
  return (
    <span className={`${base} ${styles[variant]} ${className ?? ""}`}>
      {children}
    </span>
  );
}

/* ── Money ── */
export function Money({
  value,
  currency = "MXN",
  className,
}: {
  value: number;
  currency?: string;
  className?: string;
}) {
  return (
    <span className={`data-cell ${className ?? ""}`}>
      {formatCurrency(value, currency)}
    </span>
  );
}

/* ── FormField ── */
export function FormField({
  label,
  children,
  error,
}: {
  label?: string;
  children: React.ReactNode;
  error?: string;
}) {
  return (
    <div className="field">
      {label && <label className="field-label">{label}</label>}
      {children}
      {error && (
        <div className="error-banner">
          <span className="dot" aria-hidden="true"></span>
          {error}
        </div>
      )}
    </div>
  );
}

/* ── SectionTitle ── */
export function SectionTitle({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={`section-header ${className ?? ""}`}>
      <span className="tech-label">{children}</span>
    </div>
  );
}

/* ── Métrica KPI (acepta value o children) ── */
export function KpiCard({
  className,
  label,
  value,
  children,
  variant = "default",
}: {
  className?: string;
  label: string;
  value?: React.ReactNode;
  children?: React.ReactNode;
  variant?: "default" | "success" | "warning" | "danger";
}) {
  const statColors: Record<string, string> = {
    default: "text-accent",
    success: "text-accent",
    warning: "text-amber",
    danger: "text-danger",
  };
  return (
    <div className={`kpi-card ${className ?? ""}`}>
      <span className="kpi-label">{label}</span>
      <div className={`kpi-value ${statColors[variant]}`}>
        {value ?? children}
      </div>
    </div>
  );
}

/* ── Tarjeta Highlight Ejecutivo (icono + cifra grande) ── */
export function HighlightCard({
  className,
  title,
  value,
  sub,
  icon,
  variant = "green",
  valueClassName,
}: {
  className?: string;
  title: string;
  value: React.ReactNode;
  sub?: React.ReactNode;
  icon: React.ReactNode;
  variant?: "green" | "cyan" | "amber" | "red";
  valueClassName?: string;
}) {
  const variantMap: Record<string, string> = {
    green: "highlight-icon green",
    cyan: "highlight-icon cyan",
    amber: "highlight-icon amber",
    red: "highlight-icon red",
  };
  return (
    <div className={`highlight-card ${className ?? ""}`}>
      <div className={`${variantMap[variant]}`}>{icon}</div>
      <span className="highlight-title">{title}</span>
      <div className={`highlight-value ${valueClassName ?? ""}`}>{value}</div>
      {sub && <span className="highlight-sub">{sub}</span>}
    </div>
  );
}

/* ── KPI con badge comparativo vs período anterior ── */
export function KpiWithDelta({
  className,
  label,
  value,
  delta, // ej. +24.5 (porcentaje)
  previous, // valor absoluto del período anterior
  meta, // opcional: barra de meta mensual (0-100)
  metaLabel, // opcional: texto de reemplazo para la fila de meta
}: {
  className?: string;
  label: string;
  value: React.ReactNode;
  delta?: number;
  previous?: number;
  meta?: { reached: number; goal: number };
  metaLabel?: string;
}) {
  const up = delta === undefined ? true : delta >= 0;
  const deltaColor = up ? "text-[#00FF87]" : "text-[#FF2A5F]";
  const deltaSign = delta === undefined ? "" : delta >= 0 ? "+" : "";
  const progress = meta && meta.goal > 0 ? Math.min(100, (meta.reached / meta.goal) * 100) : 0;
  return (
    <div className={`hud-kpi ${className ?? ""}`}>
      <span className="hud-kpi-label">{label}</span>
      <div className="hud-kpi-value">{value}</div>
      {delta !== undefined && (
        <div className="hud-kpi-delta">
          <span className={deltaSign === "" ? "" : deltaColor}>
            {deltaSign}{delta.toFixed(1)}%
          </span>
          {previous !== undefined && (
            <>
              <span className="text-tiny text-[#64748B] font-mono ml-1">
                vs mes anterior
              </span>
              <span className="text-tiny text-[#64748B] font-mono ml-1">
                ({formatCurrency(previous)})
              </span>
            </>
          )}
        </div>
      )}
      {metaLabel !== undefined ? (
        <div className="mt-2 text-tiny text-[#64748B] font-mono">
          {metaLabel}
        </div>
      ) : meta !== undefined && meta.goal > 0 ? (
        <div className="mt-2">
          <div className="flex justify-between text-tiny text-[#64748B] font-mono mb-1">
            <span>Meta mensual</span>
            <span>{formatCurrency(meta.goal)}</span>
          </div>
          <div className="w-full h-1.5 bg-[#0A0E1C] border border-[#1E293B] rounded-none overflow-hidden">
            <div
              className="h-full bg-[#00FF87] shadow-neon-strong"
              style={{ width: `${progress}%` }}
            />
          </div>
          <div className="flex justify-between text-tiny font-mono mt-1">
            <span
              className={progress >= 100 ? "text-[#00FF87]" : "text-[#64748B]"}
            >
              {formatCurrency(meta.reached)} / {formatCurrency(meta.goal)}
            </span>
          </div>
        </div>
      ) : null}
    </div>
  );
}

/* ── Tarjeta HUD genérica (con esquina acentuada) ── */
export function HudCard({
  className,
  title,
  subtitle,
  children,
  accent = "green",
  premium = false,
}: {
  className?: string;
  title?: string;
  subtitle?: string;
  children: React.ReactNode;
  accent?: "green" | "cyan" | "amber" | "red";
  premium?: boolean;
}) {
  const accentColors: Record<string, string> = {
    green: "#00FF87",
    cyan: "#00E5FF",
    amber: "#FFB800",
    red: "#FF2A5F",
  };
  const color = accentColors[accent];
  return (
    <div
      className={`hud-card ${premium ? "card-premium" : ""} ${premium ? `accent-${accent}` : ""} ${className ?? ""}`}
      style={{ "--hud-accent": color } as React.CSSProperties}
    >
      {title && (
        <div className="hud-card-header flex items-baseline gap-2 pb-2 border-b border-[#1E293B]">
          <span className="section-title-exec">{title}</span>
          {subtitle && (
            <span className="section-sub-exec">{subtitle}</span>
          )}
        </div>
      )}
      <div className="hud-card-body p-3">{children}</div>
    </div>
  );
}

/* ── Barra de progreso HUD ── */
export function HudProgress({
  value, // 0-100
  label,
  className,
  color = "#00FF87",
}: {
  value: number;
  label?: string;
  className?: string;
  color?: string;
}) {
  return (
    <div className={`hud-progress ${className ?? ""}`}>
      {label && (
        <div className="flex justify-between text-tiny text-[#64748B] font-mono mb-1">
          <span>{label}</span>
          <span>{value.toFixed(0)}%</span>
        </div>
      )}
      <div className="w-full h-2 bg-[#0A0E1C] border border-[#1E293B] rounded-none overflow-hidden relative">
        <div
          className="h-full"
          style={{
            background: `linear-gradient(90deg, ${color} 0%, ${color}88 100%)`,
            width: `${Math.min(100, Math.max(0, value))}%`,
            boxShadow: `0 0 14px ${color}80`,
          }}
        />
      </div>
    </div>
  );
}

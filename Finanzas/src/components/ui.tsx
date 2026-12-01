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
    <div className={`pb-3 px-4 border-b border-[#1E293B] ${className ?? ""}`}>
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
    <h3 className={`tech-title text-xs mb-0 ${className ?? ""}`}>{children}</h3>
  );
}

export function CardContent({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return <div className={`p-4 ${className ?? ""}`}>{children}</div>;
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
  const base =
    "badge-tech inline-flex items-center gap-1.5 px-2.5 py-0.5";
  const styles: Record<string, string> = {
    default: "badge-ok",
    success: "badge-ok",
    warning: "badge-warn",
    danger: "badge-danger",
    muted: "badge-info",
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
    <span className={`tech-data font-bold ${className ?? ""}`}>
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
    <div className="space-y-2">
      {label && (
        <label className="tech-label block">{label}</label>
      )}
      {children}
      {error && (
        <p className="text-[#FF2A5F] text-[0.75rem] font-mono leading-none">
          {error}
        </p>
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
    <div className={`flex items-baseline gap-2 mb-3 border-b border-[#1E293B] pb-1 ${className ?? ""}`}>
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
    default: "text-[#00FF87]",
    success: "text-[#00FF87]",
    warning: "text-[#FFB800]",
    danger: "text-[#FF2A5F]",
  };
  return (
    <div className={`panel p-4 space-y-2 ${className ?? ""}`}>
      <span className="tech-label">{label}</span>
      <div className={`tech-data text-xl ${statColors[variant]}`}>
        {value ?? children}
      </div>
    </div>
  );
}

/* ── Panel de métrica compacto (sidebar / resumen) ── */
export function StatPanel({
  className,
  label,
  value,
  variant = "default",
}: {
  className?: string;
  label: string;
  value: React.ReactNode;
  variant?: "default" | "success" | "warning" | "danger";
}) {
  const statColors: Record<string, string> = {
    default: "text-[#00FF87]",
    success: "text-[#00FF87]",
    warning: "text-[#FFB800]",
    danger: "text-[#FF2A5F]",
  };
  return (
    <div className={`panel p-4 space-y-2 ${className ?? ""}`}>
      <span className="tech-label">{label}</span>
      <div className={`tech-data text-2xl font-bold ${statColors[variant]}`}>
        {value}
      </div>
    </div>
  );
}

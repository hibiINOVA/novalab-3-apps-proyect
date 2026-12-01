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

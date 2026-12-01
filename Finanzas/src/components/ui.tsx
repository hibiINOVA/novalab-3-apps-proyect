import { formatCurrency } from "$lib/format";

export function Card({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={`panel ${className ?? ""}`}>{children}</div>;
  );
}

export function CardHeader({ children }: { children: React.ReactNode }) {
  return <div className="pb-3 px-4 border-b border-[#1E293B]">{children}</div>;
}

export function CardTitle({ children }: { children: React.ReactNode }) {
  return (
    <h3 className="tech-title text-xs mb-0">{children}</h3>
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

export function Badge({
  children,
  variant = "default",
}: {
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
  return <span className={`${base} ${styles[variant]}`}>{children}</span>;
}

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

export function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex items-baseline gap-2 mb-3 border-b border-[#1E293B] pb-1">
      <span className="tech-label">{children}</span>
    </div>
  );
}

export function KpiCard({
  label,
  value,
  variant = "default",
}: {
  label: string;
  value: React.ReactNode;
  variant?: "default" | "success" | "warning" | "danger";
}) {
  return (
    <div className="panel p-4 space-y-2">
      <span className="tech-label">{label}</span>
      <div className="tech-data text-xl">{value}</div>
    </div>
  );
}

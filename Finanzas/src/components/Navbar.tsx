import { Link, useNavigate, useLocation } from "react-router-dom";
import { useState } from "react";
import { useAuth } from "$lib/auth";
import { TermsModal } from "$components/TermsModal";

interface NavbarProps {
  user: { name?: string | null; email?: string } | null;
  onLogout: () => void;
}

export function Navbar({ user, onLogout }: NavbarProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const { isOwner: isOwnerRole } = useAuth();
  const [termsOpen, setTermsOpen] = useState(false);

  const items = [
    { to: "/", label: "RESUMEN" },
    { to: "/orders", label: "PEDIDOS" },
    { to: "/trend", label: "TENDENCIA" },
    { to: "/products", label: "PRODUCTOS" },
    { to: "/failures", label: "FALLAS" },
    { to: "/expenses", label: "GASTOS" },
    { to: "/categories", label: "CATEGORÍAS" },
    { to: "/user-stats", label: "USUARIO STATS" },
    { to: "/users", label: "USUARIOS" },
    { to: "/settings", label: "AJUSTES" },
  ];

  const isActive = (to: string) =>
    location.pathname === to ||
    (to !== "/" && location.pathname.startsWith(to + "/"));

  return (
    <header className="flex items-center justify-between h-16" style={{
      background: "#090E1A",
      borderBottom: "1px solid #1E293B",
    }}>
      <div className="flex items-center gap-3" style={{ paddingLeft: "20px" }}>
        <div
          className="w-2 h-2 rounded-full bg-[#00FF87] animate-pulse"
          style={{
            background: "var(--neon-green)",
            boxShadow: "0 0 10px var(--neon-green)",
            borderRadius: "50%",
            width: "8px",
            height: "8px",
          }}
        />
        <span
          className="f-heading"
          style={{
            fontSize: "18px",
            letterSpacing: "0.16em",
            color: "var(--text-primary)",
          }}
        >
          NOVA<span style={{ color: "var(--neon-green)" }}>LAB</span>
        </span>
        <span
          className="f-tech"
          style={{
            fontSize: "11px",
            color: "var(--neon-cyan)",
            letterSpacing: "0.2em",
          }}
        >
          // FINANZAS
        </span>
      </div>
      <nav className="hidden md:flex items-center gap-2" style={{ fontFamily: "var(--font-mono)" }}>
        {items.map((item) => {
          const active = isActive(item.to);
          return (
            <Link
              key={item.to}
              to={item.to}
              className="nav-item"
              style={{
                color: active ? "var(--neon-green)" : "var(--text-muted)",
                borderLeft: active ? "3px solid var(--neon-green)" : "transparent",
                background: active
                  ? "rgba(0, 255, 135, 0.08)"
                  : "transparent",
              }}
            >
              {item.label}
            </Link>
          );
        })}
        <a
          onClick={() => setTermsOpen(true)}
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "6px",
            padding: "11px 20px",
            color: "var(--neon-cyan)",
            border: "1px solid rgba(0, 229, 255, 0.35)",
            borderRadius: "6px",
            fontFamily: "var(--font-mono)",
            fontSize: "11px",
            fontWeight: 700,
            textTransform: "uppercase",
            letterSpacing: "0.08em",
            transition: "all 0.2s ease",
          }}
          onMouseEnter={(e) => {
            (e.currentTarget as HTMLElement).style.background =
              "rgba(0, 229, 255, 0.15)";
            (e.currentTarget as HTMLElement).style.borderColor =
              "var(--neon-cyan)";
          }}
          onMouseLeave={(e) => {
            (e.currentTarget as HTMLElement).style.background = "transparent";
            (e.currentTarget as HTMLElement).style.borderColor =
              "rgba(0, 229, 255, 0.35)";
          }}
        >
          TÉRMINOS
        </a>
      </nav>
      <div className="flex items-center gap-3" style={{ paddingRight: "20px" }}>
        <span
          className="f-tech"
          style={{
            fontSize: "11px",
            color: "var(--text-muted)",
          }}
        >
          {user?.name ?? user?.email ?? "USUARIO"}{" "}
          {isOwnerRole ? "  ·  DUEÑO" : ""}
        </span>
        <button
          onClick={() => {
            onLogout();
            navigate("/login");
          }}
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "6px",
            padding: "6px 10px",
            color: "var(--neon-green)",
            border: "1px solid rgba(0, 255, 135, 0.4)",
            borderRadius: "6px",
            fontFamily: "var(--font-tech)",
            fontSize: "11px",
            fontWeight: 700,
            textTransform: "uppercase",
            background: "transparent",
            cursor: "pointer",
            transition: "all 0.2s ease",
          }}
          onMouseEnter={(e) => {
            (e.currentTarget as HTMLElement).style.background =
              "rgba(0, 255, 135, 0.1)";
            (e.currentTarget as HTMLElement).style.color = "var(--text-primary)";
          }}
          onMouseLeave={(e) => {
            (e.currentTarget as HTMLElement).style.background = "transparent";
            (e.currentTarget as HTMLElement).style.color = "var(--neon-green)";
          }}
        >
          CERRAR
        </button>
      </div>
      {termsOpen && (
        <TermsModal open={termsOpen} onClose={() => setTermsOpen(false)} />
      )}
    </header>
  );
}

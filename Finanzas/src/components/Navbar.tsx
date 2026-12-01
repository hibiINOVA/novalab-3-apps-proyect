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
    <header className="bg-[#090E1A] border-b border-[#1E293B] z-20 shrink-0">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          <div className="flex items-center gap-3">
            <div className="w-2 h-2 rounded-full bg-[#00FF87] animate-pulse" />
            <span className="tech-title text-sm tracking-tighter">NOVALAB</span>
            <span className="tech-label text-[#00E5FF]">// FINANZAS</span>
          </div>
          <nav className="hidden md:flex items-center gap-2 text-xs font-mono">
            {items.map((item) => {
              const active = isActive(item.to);
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`px-3 py-2 rounded-none transition-colors ${
                    active
                      ? "border-l-2 border-[#00FF87] bg-[#00FF87]/10 text-[#00FF87]"
                      : "text-[#64748B] hover:text-[#F1F5F9] hover:bg-[#0B132B]/50"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
            <a
              onClick={() => setTermsOpen(true)}
              className="px-3 py-2 border border-[#00E5FF]/50 rounded-none transition text-[#00E5FF] hover:bg-[#00E5FF]/10 hover:text-[#05080F]"
            >
              TÉRMINOS
            </a>
          </nav>
          <div className="flex items-center gap-3">
            <span className="tech-label hidden sm:block">
              {user?.name ?? user?.email ?? "USUARIO"}
              {isOwnerRole ? "  ·  DUEÑO" : ""}
            </span>
            <button
              onClick={() => {
                onLogout();
                navigate("/login");
              }}
              className="text-[#00FF87] hover:text-[#05080F] hover:bg-[#00FF87]/20 px-2.5 py-1.5 border border-[#00FF87]/40 rounded transition"
            >
              CERRAR
            </button>
          </div>
        </div>
      </div>
      {termsOpen && (
        <TermsModal open={termsOpen} onClose={() => setTermsOpen(false)} />
      )}
    </header>
  );
}

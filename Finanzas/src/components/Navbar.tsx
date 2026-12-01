import { Link, useNavigate } from "react-router-dom";
import { useState } from "react";
import { useAuth } from "$lib/auth";
import { TermsModal } from "$components/TermsModal";

interface NavbarProps {
  user: { name?: string | null; email?: string } | null;
  onLogout: () => void;
}

export function Navbar({ user, onLogout }: NavbarProps) {
  const navigate = useNavigate();
  const { isOwner: isOwnerRole } = useAuth();
  const [termsOpen, setTermsOpen] = useState(false);

  const items = [
    { to: "/", label: "Resumen" },
    { to: "/orders", label: "Pedidos" },
    { to: "/trend", label: "Tendencia" },
    { to: "/products", label: "Productos" },
    { to: "/failures", label: "Fallas" },
    { to: "/expenses", label: "Gastos" },
    { to: "/categories", label: "Categorías" },
    { to: "/user-stats", label: "Usuarios stats" },
    { to: "/users", label: "Usuarios" },
    { to: "/settings", label: "Ajustes" },
  ];

  return (
    <header className="bg-[#05080F] border-b border-[#1E293B]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          <div className="flex items-center gap-3">
            <span className="tech-title text-sm">NOVALAB</span>
            <span className="tech-label">finanzas</span>
          </div>
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium">
            {items.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className={`px-3 py-2 border border-transparent rounded-none transition ${
                  window.location.pathname === item.to
                    ? "border-[#00FF87] text-[#00FF87] bg-[#00FF87]/08"
                    : "text-[#64748B] hover:text-[#F1F5F9]"
                }`}
              >
                {item.label}
              </Link>
            ))}
            <a
              onClick={() => setTermsOpen(true)}
              className="px-3 py-2 border border-[#00E5FF] rounded-none transition text-[#00E5FF] hover:bg-[#00E5FF]/10 hover:text-[#05080F]"
            >
              Términos y Privacidad
            </a>
          </nav>
          <div className="flex items-center gap-3">
            <span className="tech-label hidden sm:block">
              {user?.name ?? user?.email ?? "Usuario"}
              {isOwnerRole ? "  ·  DUEÑO" : ""}
            </span>
            <button
              onClick={() => {
                onLogout();
                navigate("/login");
              }}
              className="text-[#00FF87] hover:text-[#00FF87]/80 underline decoration-[#00FF87]/40"
            >
              Cerrar sesión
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

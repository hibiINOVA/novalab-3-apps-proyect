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
    <header className="bg-[#0B132B] text-white shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          <div className="flex items-center gap-3">
            <span className="text-xl font-bold tracking-tight">NOVALAB</span>
            <span className="text-xs text-[#00FF87] font-bold tracking-wider uppercase">
              finanzas
            </span>
          </div>
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium">
            {items.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className={`px-3 py-2 rounded-md transition ${
                  window.location.pathname === item.to
                    ? "bg-[#00FF87] text-[#0B132B]"
                    : "text-gray-300 hover:text-white hover:bg-white/10"
                }`}
              >
                {item.label}
              </Link>
            ))}
            <a
              onClick={() => setTermsOpen(true)}
              className="px-3 py-2 rounded-md transition text-[#00FF87] hover:text-[#00FF87]/80 underline"
            >
              Términos y Privacidad
            </a>
          </nav>
          <div className="flex items-center gap-3">
            <span className="text-sm text-gray-300 hidden sm:block">
              {user?.name ?? user?.email ?? "Usuario"}
              {isOwnerRole ? "  ·  dueño" : ""}
            </span>
            <button
              onClick={() => {
                onLogout();
                navigate("/login");
              }}
              className="text-sm text-[#00FF87] underline hover:text-[#00FF87]/80"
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

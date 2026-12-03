import { Outlet, useNavigate, useLocation } from "react-router-dom";
import { useEffect } from "react";
import { useAuth } from "$lib/auth";
import { Navbar } from "$components/Navbar";

const TERMS_KEY = "novalab_terms_accepted_v1";

const SIDEBAR_ITEMS = [
  { to: "/", label: "Resumen Ejecutivo", icon: "▢" },
  { to: "/trend", label: "Tendencias y Proyecciones", icon: "↬" },
  { to: "/orders", label: "Pedidos y Márgenes", icon: "☰" },
  { to: "/products", label: "Productos y Rentabilidad", icon: "⌬" },
  { to: "/expenses", label: "Gastos y Categorías", icon: "¢" },
  { to: "/failures", label: "Fallas y Merma", icon: "⚠" },
  { to: "/users", label: "Equipo y Productividad", icon: "⌘" },
  { to: "/settings", label: "Configuración Fiscal", icon: "⚙" },
];

export function Layout() {
  const { logout, user, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    if (!isAuthenticated) {
      navigate("/login", { replace: true });
      return;
    }
    if (localStorage.getItem(TERMS_KEY) !== "true") {
      navigate("/login", { replace: true });
    }
  }, [isAuthenticated, navigate]);

  const isActive = (to: string) =>
    location.pathname === to ||
    (to !== "/" && location.pathname.startsWith(to + "/"));

  return (
    <div className="app-shell">
      <Navbar user={user} onLogout={logout} />
      <div className="app-body">
        <aside className="app-sidebar">
          <div className="nav-brand">
            NOVA<span style={{ color: "var(--neon-green)" }}>LAB</span>
          </div>
          <nav className="nav-list">
            {SIDEBAR_ITEMS.map((item) => {
              const active = isActive(item.to);
              return (
                <a
                  key={item.to}
                  href={item.to}
                  onClick={(e) => {
                    e.preventDefault();
                    navigate(item.to);
                  }}
                  className={`nav-item ${active ? "active" : ""}`}
                >
                  <span className="icon" aria-hidden="true">
                    {item.icon}
                  </span>
                  {item.label}
                </a>
              );
            })}
          </nav>
          <div className="nav-footer p-4 border-t border-[#1E293B]">
            <div className="flex items-baseline gap-1 mb-2">
              <span className="tech-data text-xs text-[#00E5FF]">
                {user?.name ?? user?.email ?? "USUARIO"}
              </span>
              <span className="text-[0.55rem] text-[#64748B] font-mono ml-0.5">
                · DUEÑO
              </span>
            </div>
            <button
              onClick={() => {
                onLogout();
                navigate("/login");
              }}
              className="w-full btn-ghost text-xs text-[#00FF87] hover:bg-[#00FF87]/10 hover:border-[#00FF87]"
            >
              Cerrar sesión
            </button>
          </div>
        </aside>
        <div className="app-main">
          <main>
            <Outlet />
          </main>
        </div>
      </div>
    </div>
  );
}

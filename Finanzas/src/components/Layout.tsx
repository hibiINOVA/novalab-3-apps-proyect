import { Outlet, useNavigate } from "react-router-dom";
import { useEffect } from "react";
import { useAuth } from "$lib/auth";
import { Navbar } from "$components/Navbar";

const TERMS_KEY = "novalab_terms_accepted_v1";

export function Layout() {
  const { logout, user, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!isAuthenticated) {
      navigate("/login", { replace: true });
      return;
    }
    if (localStorage.getItem(TERMS_KEY) !== "true") {
      navigate("/login", { replace: true });
    }
  }, [isAuthenticated, navigate]);

  return (
    <div className="app-shell">
      <Navbar user={user} onLogout={logout} />
      <div className="app-body">
        <aside className="app-sidebar">
          <div className="nav-brand">
            NOVA<span style={{ color: "var(--neon-green)" }}>LAB</span>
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

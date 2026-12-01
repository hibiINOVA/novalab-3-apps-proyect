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
    <div className="flex h-screen flex-col bg-[#070B14]">
      <Navbar user={user} onLogout={logout} />
      <div className="flex-1 overflow-hidden bg-[#070B14]">
        <div className="flex h-full">
          <aside className="hidden md:flex flex-col w-64 border-r border-[#1E293B] bg-[#090E1A]/80 shrink-0 z-10">
            <div className="flex h-full flex-col">
              <Outlet context={{ user, onLogout: logout }} />
            </div>
          </aside>
          <div className="flex-1 overflow-x-hidden overflow-y-auto bg-[#070B14]">
            <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
              <Outlet />
            </main>
          </div>
        </div>
      </div>
    </div>
  );
}

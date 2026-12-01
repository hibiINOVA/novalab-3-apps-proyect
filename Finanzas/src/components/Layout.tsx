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
    <div className="flex h-screen flex-col bg-[#05080F]">
      <Navbar user={user} onLogout={logout} />
      <div className="flex-1 overflow-x-hidden overflow-y-auto bg-[#05080F]">
        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

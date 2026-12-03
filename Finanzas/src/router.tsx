import { createBrowserRouter } from "react-router-dom";
import { Layout } from "./components/Layout";
import { HudErrorBoundary } from "./components/HudErrorBoundary";
import { Login } from "./pages/Login";
import { Dashboard } from "./pages/Dashboard";
import { Orders } from "./pages/Orders";
import { Trend } from "./pages/Trend";
import { Products } from "./pages/Products";
import { Failures } from "./pages/Failures";
import { Expenses } from "./pages/Expenses";
import { Settings } from "./pages/Settings";
import { Users } from "./pages/Users";
import { Categories } from "./pages/Categories";
import { UserStats } from "./pages/UserStats";
import { Register } from "./pages/Register";
import { requireOwner } from "./lib/auth";
import { useRouteError } from "react-router-dom";

const HUD_BG = "#0B132B";
const HUD_PANEL = "#111B33";
const HUD_ACCENT = "#FF3366";

export function RouterError() {
  const error = useRouteError();
  return (
    <div
      className="flex h-full flex-col items-center justify-center text-[#F1F5F9] font-mono"
      style={{
        background: HUD_BG,
        color: "#F1F5F9",
      }}
    >
      <div
        className="flex flex-col items-center gap-4 p-8 border-2 border-[#1E293B] rounded-none shadow-neon-strong"
        style={{
          background: HUD_PANEL,
          borderColor: HUD_ACCENT,
          boxShadow: `0 0 24px ${HUD_ACCENT}40`,
          maxWidth: 420,
        }}
      >
        <div
          className="w-16 h-16 border-2 border-[#FF3366] rounded-full animate-pulse"
          style={{ boxShadow: `0 0 20px ${HUD_ACCENT}80` }}
        />
        <h2 className="text-xl font-bold text-[#FF3366] tracking-widest uppercase">
          FALLA DEL TERMINAL
        </h2>
        <p className="text-xs text-[#64748B] leading-relaxed text-center">
          {error instanceof Error
            ? error.message
            : "Error inesperado en la terminal HUD."}
        </p>
        <button
          onClick={() => window.location.reload()}
          className="px-4 py-2 text-xs font-bold uppercase border border-[#FF3366] text-[#FF3366] hover:bg-[#FF3366]/10 transition-colors"
        >
          Recargar terminal
        </button>
      </div>
    </div>
  );
}

const router = createBrowserRouter(
  [
    {
      path: "/",
      Component: () => (
        <HudErrorBoundary>
          <Layout />
        </HudErrorBoundary>
      ),
      errorElement: <RouterError />,
      children: [
        { index: true, Component: requireOwner(Dashboard), errorElement: <RouterError /> },
        { path: "orders", Component: requireOwner(Orders), errorElement: <RouterError /> },
        { path: "trend", Component: requireOwner(Trend), errorElement: <RouterError /> },
        { path: "products", Component: requireOwner(Products), errorElement: <RouterError /> },
        { path: "failures", Component: requireOwner(Failures), errorElement: <RouterError /> },
        { path: "expenses", Component: requireOwner(Expenses), errorElement: <RouterError /> },
        { path: "settings", Component: requireOwner(Settings), errorElement: <RouterError /> },
        { path: "users", Component: requireOwner(Users), errorElement: <RouterError /> },
        { path: "categories", Component: requireOwner(Categories), errorElement: <RouterError /> },
        { path: "user-stats", Component: requireOwner(UserStats), errorElement: <RouterError /> },
      ],
    },
    { path: "/login", Component: Login },
    { path: "/register", Component: Register },
  ],
  { basename: import.meta.env.BASE_URL },
);

export default router;

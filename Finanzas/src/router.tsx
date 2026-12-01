import { createBrowserRouter } from "react-router-dom";
import { Layout } from "./components/Layout";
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

const router = createBrowserRouter(
  [
    {
      path: "/",
      Component: Layout,
      children: [
        { index: true, Component: requireOwner(Dashboard) },
        { path: "orders", Component: requireOwner(Orders) },
        { path: "trend", Component: requireOwner(Trend) },
        { path: "products", Component: requireOwner(Products) },
        { path: "failures", Component: requireOwner(Failures) },
        { path: "expenses", Component: requireOwner(Expenses) },
        { path: "settings", Component: requireOwner(Settings) },
        { path: "users", Component: requireOwner(Users) },
        { path: "categories", Component: requireOwner(Categories) },
        { path: "user-stats", Component: requireOwner(UserStats) },
      ],
    },
    { path: "/login", Component: Login },
    { path: "/register", Component: Register },
  ],
  { basename: import.meta.env.BASE_URL },
);

export default router;

/// <reference types="vite/client" />
import type {
  FinanceSummary,
  FinanceOrder,
  FinanceTrendPoint,
  FinanceProduct,
  FinanceFailure,
  FinanceInsights,
  Expense,
  ExpenseCreateRequest,
  ExpenseUpdateRequest,
  MonthlyGoal,
  MonthlyGoalUpdate,
  Branding,
  LoginRequest,
  RegisterRequest,
  LoginResponse,
  ErrorBody,
  OrganizationMember,
  UserStatsResponse,
} from "$lib/types";
import { queryClient } from "$lib/queryClient";
import { clearSession } from "$lib/auth";

const API_BASE = import.meta.env.VITE_API_BASE_URL ?? "/api";

// Asegura que toda petición lleve el prefijo /api (requerido por el proxy
// inverso Nginx que solo enruta /api/* y /ws hacia FastAPI). Si la URL base
// ya termina en /api no se duplica el prefijo (evita /api/api/...).
function apiUrl(path: string): string {
  const base = API_BASE.replace(/\/+$/, ""); // quita slashes finales
  const alreadyApi = /\/api$/i.test(base);
  const prefix = alreadyApi ? "" : "/api";
  return `${base}${prefix}${path}`;
}

class ApiError extends Error {
  constructor(
    public status: number,
    public body: ErrorBody,
  ) {
    super(body.message);
    this.name = "ApiError";
  }
}

function loginUrl(): string {
  // Respeta BASE_URL (p. ej. /novalab-3-apps-proyect/finanzas/) para que el
  // redireccionamiento funcione en GitHub Pages sin ir a la raíz del dominio.
  const base = (import.meta.env.BASE_URL || "/").replace(/\/+$/, "");
  return `${base}/login`.replace(/\/+/g, "/");
}

function onUnauthorized(): void {
  // El token es inválido o expiró: limpia sesión, caché de consultas y redirige
  // al login para que el usuario vuelva a autenticarse en lugar de quedarse
  // con una pantalla trabada mostrando "Token inválido o expirado.".
  clearSession();
  queryClient.clear();
  window.location.href = loginUrl();
}

async function request<T>(
  input: RequestInfo | URL,
  init?: RequestInit,
): Promise<T> {
  const token =
    typeof localStorage !== "undefined"
      ? localStorage.getItem("nv_token")
      : null;
  const res = await fetch(input, {
    headers: {
      Accept: "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(init?.headers ?? {}),
    },
    ...init,
  });
  if (res.status === 401) {
    onUnauthorized();
    throw new ApiError(401, { code: "unauthorized", message: "Token inválido o expirado." });
  }
  if (!res.ok) {
    let body: ErrorBody = { code: "error", message: `Error ${res.status}` };
    try {
      body = (await res.json()) as ErrorBody;
    } catch {
      // ignore
    }
    throw new ApiError(res.status, body);
  }
  const ct = res.headers.get("content-type") ?? "";
  if (ct.includes("application/json")) {
    return (await res.json()) as T;
  }
  return (await res.text()) as unknown as T;
}

export const financeApi = {
  login: (body: LoginRequest) =>
    request<LoginResponse>(apiUrl("/auth/login"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }),

  register: (body: RegisterRequest) =>
    request<LoginResponse>(apiUrl("/auth/register"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }),

  getBranding: () => request<Branding>(apiUrl("/public/branding")),

  getSummary: (month: string) =>
    request<FinanceSummary>(apiUrl(`/finance/summary?month=${month}`)),

  getOrders: (params?: { month?: string; status?: string; q?: string }) => {
    const qs = new URLSearchParams();
    if (params?.month) qs.set("month", params.month);
    if (params?.status) qs.set("status", params.status);
    if (params?.q) qs.set("q", params.q);
    return request<FinanceOrder[]>(apiUrl(`/finance/orders?${qs}`));
  },

  getTrend: () => request<FinanceTrendPoint[]>(apiUrl("/finance/trend")),

  getProducts: () => request<FinanceProduct[]>(apiUrl("/finance/products")),

  getFailures: (month: string) =>
    request<FinanceFailure[]>(apiUrl(`/finance/failures?month=${month}`)),

  getExpenses: (month?: string) => {
    const qs = month ? `?month=${month}` : "";
    return request<Expense[]>(apiUrl(`/finance/expenses${qs}`));
  },

  createExpense: (body: ExpenseCreateRequest) =>
    request<Expense>(apiUrl("/finance/expenses"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }),

  updateExpense: (id: number, body: ExpenseUpdateRequest) =>
    request<Expense>(apiUrl(`/finance/expenses/${id}`), {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }),

  deleteExpense: (id: number) =>
    request<void>(apiUrl(`/finance/expenses/${id}`), {
      method: "DELETE",
    }),

  getGoal: (month: string) =>
    request<MonthlyGoal>(apiUrl(`/finance/goal?month=${month}`)),

  updateGoal: (month: string, body: MonthlyGoalUpdate) =>
    request<MonthlyGoal>(apiUrl(`/finance/goal?month=${month}`), {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }),

  getInsights: (month: string, period: string = "current_month") =>
    request<FinanceInsights>(
      apiUrl(`/finance/insights?month=${month}&period=${period}`),
    ),

  getMembers: () =>
    request<OrganizationMember[]>(apiUrl("/organizations/members")),

  getUserStats: () => request<UserStatsResponse>(apiUrl("/stats/users")),
};

export { ApiError };

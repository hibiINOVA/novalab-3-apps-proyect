import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { financeApi } from "$lib/api";
import { useAuth } from "$lib/auth";
import { Card, CardContent, CardHeader, CardTitle } from "$components/ui";
import { TermsModal } from "$components/TermsModal";

const TERMS_KEY = "novalab_terms_accepted_v1";

export function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [role, setRole] = useState<"owner" | "operator">("owner");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [termsLoading, setTermsLoading] = useState(true);
  const [termsModalOpen, setTermsModalOpen] = useState(false);

  useEffect(() => {
    const stored = localStorage.getItem(TERMS_KEY);
    setTermsAccepted(stored === "true");
    setTermsLoading(false);
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!termsAccepted) return;
    if (password !== confirmPassword) {
      setError("Las contraseñas no coinciden.");
      return;
    }
    if (password.length < 8) {
      setError("La contraseña debe tener al menos 8 caracteres.");
      return;
    }
    setLoading(true);
    try {
      const res = await financeApi.register({
        name,
        email,
        password,
        role,
      });
      register(res);
      localStorage.setItem(TERMS_KEY, "true");
      navigate("/", { replace: true });
    } catch (err: any) {
      setError(
        err?.body?.message ?? "No se pudo crear la cuenta. Inténtalo de nuevo.",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card className="w-full max-w-md mx-auto mt-10">
      <CardHeader>
        <CardTitle>Crear cuenta — Finanzas</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {error && (
          <div className="rounded-md bg-[#FEF2F2] p-3 text-[#B91C1C] text-sm border border-[#FECACA]">
            {error}
          </div>
        )}
        {termsLoading ? (
          <div className="text-xs text-[#6B7280] text-center">Cargando…</div>
        ) : (
          <>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-[#6B7280] mb-1">
                  Nombre completo
                </label>
                <input
                  type="text"
                  required
                  className="w-full border border-[#D1D5DB] rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-[#00FF87]"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-[#6B7280] mb-1">
                  Correo electrónico
                </label>
                <input
                  type="email"
                  required
                  className="w-full border border-[#D1D5DB] rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-[#00FF87]"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-[#6B7280] mb-1">
                  Contraseña
                </label>
                <input
                  type="password"
                  required
                  minLength={8}
                  className="w-full border border-[#D1D5DB] rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-[#00FF87]"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-[#6B7280] mb-1">
                  Confirmar contraseña
                </label>
                <input
                  type="password"
                  required
                  className="w-full border border-[#D1D5DB] rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-[#00FF87]"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-[#6B7280] mb-1">
                  Rol
                </label>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value as "owner" | "operator")}
                  disabled={loading}
                  className="w-full border border-[#D1D5DB] rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-[#00FF87] bg-white"
                >
                  <option value="owner">Dueño (owner)</option>
                  <option value="operator">Operador (operator)</option>
                </select>
              </div>
              <div className="flex items-start gap-2">
                <input
                  type="checkbox"
                  checked={termsAccepted}
                  onChange={(e) => setTermsAccepted(e.target.checked)}
                  className="mt-1 rounded border-[#D1D5DB] text-[#00FF87] focus:ring-[#00FF87]"
                  disabled={loading}
                />
                <label className="text-sm text-[#6B7280] leading-none cursor-pointer select-none">
                  He leído y acepto los{" "}
                  <span
                    onClick={() => setTermsModalOpen(true)}
                    className="text-[#00FF87] underline hover:text-[#00FF87]/80"
                  >
                    Términos y Condiciones de Uso y Aviso de Privacidad
                  </span>
                  .
                </label>
              </div>
              {!termsAccepted && (
                <p className="text-xs text-[#B91C1C] text-center">
                  Debes aceptar los Términos y Condiciones para continuar.
                </p>
              )}
              <button
                type="submit"
                disabled={loading || !termsAccepted}
                className="w-full bg-[#0B132B] text-white py-2 rounded-md font-semibold disabled:opacity-60 hover:bg-[#0B132B]/90"
              >
                {loading ? "Creando cuenta…" : "Crear cuenta"}
              </button>
            </form>
            <TermsModal
              open={termsModalOpen}
              onClose={() => setTermsModalOpen(false)}
            />
          </>
        )}
        <p className="text-xs text-center text-[#6B7280]">
          ¿Ya tienes cuenta?{" "}
          <a
            href="/login"
            onClick={(e) => {
              e.preventDefault();
              navigate("/login");
            }}
            className="text-[#00FF87] underline hover:text-[#00FF87]/80"
          >
            Inicia sesión
          </a>
        </p>
      </CardContent>
    </Card>
  );
}

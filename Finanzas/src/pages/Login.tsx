import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { financeApi } from "$lib/api";
import { useAuth } from "$lib/auth";
import { Card, CardContent, CardHeader, CardTitle } from "$components/ui";
import { TermsModal } from "$components/TermsModal";

const TERMS_KEY = "novalab_terms_accepted_v1";

export function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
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
    setLoading(true);
    try {
      const res = await financeApi.login({ email, password });
      if (res.user.role !== "owner") {
        setError("Finanzas solo está disponible para el rol dueño.");
        return;
      }
      login(res);
      localStorage.setItem(TERMS_KEY, "true");
      navigate("/", { replace: true });
    } catch (err: any) {
      setError(
        err?.body?.message ?? "No se pudo iniciar sesión. Inténtalo de nuevo.",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card className="w-full max-w-md mx-auto mt-10 panel-highlight">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <span className="tech-label">SYS.AUTH</span>
          INICIAR SESIÓN
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {error && (
          <div className="alert-tech alert-error">{error}</div>
        )}
        {termsLoading ? (
          <div className="text-xs text-[#64748B] text-center">Cargando…</div>
        ) : (
          <>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="tech-label block">Correo electrónico</label>
                <input
                  type="email"
                  required
                  className="input-tech"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
              <div>
                <label className="tech-label block">Contraseña</label>
                <input
                  type="password"
                  required
                  className="input-tech"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>
              <div className="flex items-start gap-2">
                <input
                  type="checkbox"
                  checked={termsAccepted}
                  onChange={(e) => setTermsAccepted(e.target.checked)}
                  className="mt-1 w-4 h-4 rounded-none border-[#1E293B] text-[#00FF87] focus:ring-[#00FF87] bg-[#0A0E1C]"
                  disabled={loading}
                />
                <label className="text-sm text-[#64748B] leading-none cursor-pointer select-none">
                  He leído y acepto los{" "}
                  <span
                    onClick={() => setTermsModalOpen(true)}
                    className="text-[#00FF87] underline decoration-[#00FF87]/40 hover:decoration-[#00FF87]"
                  >
                    Términos y Condiciones de Uso y Aviso de Privacidad
                  </span>
                  .
                </label>
              </div>
              {!termsAccepted && (
                <p className="text-xs text-[#FF2A5F] text-center font-mono">
                  Debes aceptar los Términos y Condiciones para continuar.
                </p>
              )}
              <button
                type="submit"
                disabled={loading || !termsAccepted}
                className="btn-primary"
              >
                {loading ? "INGRESANDO…" : "INGRESAR"}
              </button>
            </form>
            <TermsModal
              open={termsModalOpen}
              onClose={() => setTermsModalOpen(false)}
            />
          </>
        )}
        <p className="text-xs text-center text-[#64748B] font-mono">
          ¿Ya tienes cuenta?{" "}
          <a
            href="/login"
            onClick={(e) => {
              e.preventDefault();
              navigate("/login");
            }}
            className="text-[#00FF87] underline decoration-[#00FF87]/40 hover:decoration-[#00FF87]"
          >
            Inicia sesión
          </a>
        </p>
      </CardContent>
    </Card>
  );
}

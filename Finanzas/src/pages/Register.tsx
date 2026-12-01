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
    <div className="min-h-screen w-full flex items-center justify-center p-6 sm:p-12 bg-[#070B14]">
      <div className="relative w-full max-w-md">
        {/* Acentos de esquina neón */}
        <div className="absolute top-0 left-0 w-1 h-1 bg-[#00FF87] box-shadow-[0_0_8px_rgba(0,255,135,0.8)]" />
        <div className="absolute top-0 right-0 w-1 h-1 bg-[#00E5FF] box-shadow-[0_0_8px_rgba(0,229,255,0.8)]" />
        <div className="absolute bottom-0 left-0 w-1 h-1 bg-[#00E5FF] box-shadow-[0_0_8px_rgba(0,229,255,0.8)]" />
        <div className="absolute bottom-0 right-0 w-1 h-1 bg-[#00FF87] box-shadow-[0_0_8px_rgba(0,255,135,0.8)]" />

        <Card
          className="w-full bg-[#0D1322]/95 border border-[#1E293B] shadow-[0_0_40px_rgba(0,255,135,0.08)] z-10"
        >
          <CardHeader className="border-color-[#1E293B]/60">
            <div className="flex items-center gap-2 mb-1">
              <div className="w-2 h-2 rounded-full bg-[#00FF87] animate-pulse" />
              <span className="tech-label text-[#00FF87]">NODO ONLINE · ENDER3</span>
            </div>
            <CardTitle className="flex items-center gap-2">
              <span className="tech-label text-xs">NOVALAB</span>
              <span className="tech-label text-xs text-[#64748B]">//</span>
              <span className="tech-label text-xs text-[#00E5FF]">FINANZAS CORE</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-5 pt-1">
            {error && (
              <div className="bg-[#FF2A5F]/10 border border-[#FF2A5F]/40 text-[#FF2A5F] px-3 py-2.5 rounded text-xs font-mono">
                {error}
              </div>
            )}
            {termsLoading ? (
              <div className="text-xs text-[#64748B] text-center">Cargando…</div>
            ) : (
              <>
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div>
                    <label className="tech-label block mb-1">Nombre completo</label>
                    <input
                      type="text"
                      required
                      className="input-tech"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="tech-label block mb-1">Correo electrónico</label>
                    <input
                      type="email"
                      required
                      className="input-tech"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="tech-label block mb-1">Contraseña</label>
                    <input
                      type="password"
                      required
                      minLength={8}
                      className="input-tech"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="tech-label block mb-1">Confirmar contraseña</label>
                    <input
                      type="password"
                      required
                      className="input-tech"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="tech-label block mb-1">Rol</label>
                    <select
                      value={role}
                      onChange={(e) => setRole(e.target.value as "owner" | "operator")}
                      disabled={loading}
                      className="input-tech select-tech"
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
                      className="mt-0.5 w-4 h-4 rounded-none border-[#334155] text-[#00FF87] focus:ring-[#00FF87] bg-[#070B14] accent-[#00FF87]"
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
                    className="w-full py-3 bg-[#00FF87] hover:bg-[#00e077] text-[#05080F] font-bold tracking-wider uppercase rounded shadow-[0_0_20px_rgba(0,255,135,0.25)] transition tech-label"
                  >
                    {loading ? "CREANDO CUENTA…" : "CREAR CUENTA"}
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
      </div>
    </div>
  );
}

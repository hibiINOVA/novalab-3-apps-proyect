import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { financeApi } from "$lib/api";
import { useAuth } from "$lib/auth";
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
    <div className="auth-container">
      <div className="auth-glow" aria-hidden="true" />
      <div className="auth-card">
        <div className="status-bar">
          <div className="status-dot" aria-hidden="true"></div>
          <span className="status-label">NODO ACTIVO // ENDER3 · TLS 1.3</span>
        </div>
        <div className="brand-wrapper">
          <div className="brand-name">NOVALAB</div>
          <div className="brand-sub">FINANZAS &amp; TESORERÍA</div>
        </div>
        <form onSubmit={handleSubmit} className="form">
          {error && (
            <div className="error-banner">
              <span className="dot" aria-hidden="true"></span>
              {error}
            </div>
          )}
          {!termsLoading ? (
            <>
              <div className="field">
                <label className="field-label">Nombre completo</label>
                <input
                  type="text"
                  className="field-input"
                  placeholder="Nombre y apellidos"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>
              <div className="field">
                <label className="field-label">Correo electrónico</label>
                <input
                  type="email"
                  className="field-input"
                  placeholder="ej. finanzas@novalab.mx"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
              <div className="field">
                <label className="field-label">Contraseña</label>
                <input
                  type="password"
                  className="field-input"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  minLength={8}
                />
              </div>
              <div className="field">
                <label className="field-label">Confirmar contraseña</label>
                <input
                  type="password"
                  className="field-input"
                  placeholder="••••••••"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                />
              </div>
              <div className="field">
                <label className="field-label">Rol</label>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value as "owner" | "operator")}
                  disabled={loading}
                  className="field-input"
                >
                  <option value="owner">Dueño (owner)</option>
                  <option value="operator">Operador (operator)</option>
                </select>
              </div>
              <div className="terms-row">
                <input
                  type="checkbox"
                  className="terms-checkbox"
                  checked={termsAccepted}
                  onChange={(e) => setTermsAccepted(e.target.checked)}
                  disabled={loading}
                />
                <label className="terms-label">
                  He leído y acepto los{" "}
                  <span
                    onClick={() => setTermsModalOpen(true)}
                    className="cursor-pointer"
                    style={{
                      color: "var(--neon-cyan)",
                      textDecoration: "underline",
                      textDecorationColor: "rgba(0, 229, 255, 0.35)",
                    }}
                  >
                    Términos y Condiciones de Uso y Aviso de Privacidad
                  </span>
                  .
                </label>
              </div>
              {!termsAccepted && (
                <div className="error-banner" style={{ borderColor: "rgba(255, 42, 95, 0.35)", borderLeftColor: "var(--neon-red)" }}>
                  <span className="dot" style={{ background: "var(--neon-red)", boxShadow: "0 0 8px var(--neon-red)" }} aria-hidden="true"></span>
                  Debes aceptar los Términos y Condiciones para continuar.
                </div>
              )}
              <button
                type="submit"
                disabled={loading || !termsAccepted}
                className="btn-primary"
              >
                {loading ? "CREANDO CUENTA…" : "CREAR CUENTA"}
              </button>
            </>
          ) : (
            <div style={{ textAlign: "center", color: "var(--text-muted)", fontFamily: "var(--font-mono)", fontSize: "12px" }}>
              Cargando términos…
            </div>
          )}
        </form>
        <div className="link-footer">
          ¿Ya tienes cuenta?{" "}
          <a
            href="/login"
            onClick={(e) => {
              e.preventDefault();
              navigate("/login");
            }}
            className="cursor-pointer"
          >
            Inicia sesión
          </a>
        </div>
      </div>
      {termsModalOpen && (
        <TermsModal open={termsModalOpen} onClose={() => setTermsModalOpen(false)} />
      )}
    </div>
  );
}

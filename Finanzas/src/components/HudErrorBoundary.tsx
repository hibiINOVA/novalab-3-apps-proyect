import { Component, ErrorInfo, ReactNode } from "react";

const HUD_BG = "#0B132B";
const HUD_PANEL = "#111B33";
const HUD_ACCENT = "#FF3366";
const HUD_CYAN = "#00E5FF";

interface HudErrorBoundaryProps {
  children: ReactNode;
}

interface HudErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}

export class HudErrorBoundary extends Component<
  HudErrorBoundaryProps,
  HudErrorBoundaryState
> {
  state: HudErrorBoundaryState = { hasError: false, error: null };

  static getDerivedStateFromError(error: Error): HudErrorBoundaryState {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
    console.error(
      "[NOVALAB HUD] ErrorBoundary capturó error:",
      error,
      errorInfo,
    );
  }

  handleRetry = () => {
    this.setState({ hasError: false, error: null });
    window.location.reload();
  };

  handleBackToTerminal = () => {
    window.location.href = window.location.pathname.split("/").slice(0, -1).join("/") || "/";
  };

  render() {
    if (this.state.hasError) {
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
              {this.state.error?.message ??
                "Error inesperado en la terminal HUD."}
            </p>
            <div className="flex flex-col sm:flex-row gap-3 mt-4">
              <button
                onClick={this.handleRetry}
                className="px-4 py-2 text-xs font-bold uppercase border border-[#FF3366] text-[#FF3366] hover:bg-[#FF3366]/10 transition-colors"
              >
                Recargar terminal
              </button>
              <button
                onClick={this.handleBackToTerminal}
                className="px-4 py-2 text-xs font-bold uppercase border border-[#1E293B] text-[#00E5FF] hover:bg-[#00E5FF]/10 transition-colors"
              >
                Volver al resumen
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

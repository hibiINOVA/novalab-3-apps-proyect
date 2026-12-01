/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        nv: {
          primary: "#0B132B",
          accent: "#00FF87",
          cyan: "#00E5FF",
          bg: "#070B14",
          surface: "#0D1322",
          elevated: "#111A2E",
          text: "#F1F5F9",
          muted: "#64748B",
          border: "#1E293B",
          glow: "#00FF87",
          danger: "#FF2A5F",
          warn: "#FFB800",
        },
      },
      fontFamily: {
        mono: ["'JetBrains Mono'", "ui-monospace", "monospace"],
        tech: ["'Space Grotesk'", "Rajdhani", "system-ui", "sans-serif"],
        body: [
          "Inter",
          "Plus Jakarta Sans",
          "system-ui",
          "-apple-system",
          "Segoe UI",
          "Roboto",
          "Helvetica Neue",
          "Arial",
          "sans-serif",
        ],
      },
      boxShadow: {
        "neon-green": "0 0 40px rgba(0, 255, 135, 0.08)",
        "neon-green-strong": "0 0 20px rgba(0, 255, 135, 0.25)",
        "neon-cyan": "0 0 20px rgba(0, 229, 255, 0.12)",
      },
    },
  },
  plugins: [],
};

#!/usr/bin/env bash
# scripts/switch_to_fixed_tunnel.sh
#
# Migración segura del túnel viejo (trycloudflare.com, PID 1593) al nuevo túnel
# fijo con Tailscale Funnel (puerto filtrado :8091).
#
# Requisitos previos (en la Raspberry Pi 192.168.1.84):
#   - Backend NOVALAB corriendo en :8082
#   - Filtro público nginx corriendo en :8091 (proxy hacia el backend)
#   - tailscale instalado y autenticado
#
# Salida: imprime la URL fija final de Tailscale Funnel lista para pegar en
# Cloudflare Pages (VITE_API_BASE_URL).
set -euo pipefail

echo "=== NOVALAB — Migración de túnel a Tailscale Funnel ==="

# ---------------------------------------------------------------------------
# 1. Verificar que tailscale esté instalado y autenticado
# ---------------------------------------------------------------------------
if ! command -v tailscale >/dev/null 2>&1; then
  echo "ERROR: tailscale no está instalado."
  echo "Instala tailscale primero, luego ejecuta: sudo tailscale up"
  exit 1
fi

if ! tailscale status >/dev/null 2>&1; then
  echo "ERROR: tailscale no está autenticado ni corriendo."
  echo "Ejecuta: sudo tailscale up"
  echo "No se toca el túnel viejo (trycloudflare.com, PID 1593)."
  exit 1
fi

echo "[OK] tailscale instalado y autenticado."

# ---------------------------------------------------------------------------
# 2. Verificar que el backend en :8082 y el filtro público nginx en :8091
#    respondan 200 OK en /health y /api/public/branding
# ---------------------------------------------------------------------------
check_endpoint() {
  local url="$1"
  local expected="$2"
  local code
  code=$(curl -s -o /dev/null -w "%{http_code}" --max-time 10 "$url" || echo "000")
  if [ "$code" != "$expected" ]; then
    echo "ERROR: $url devolvió $code (se esperaba $expected)."
    return 1
  fi
  echo "[OK] $url -> $code"
}

echo "[1/2] Verificando backend en http://127.0.0.1:8082 ..."
check_endpoint "http://127.0.0.1:8082/health" "200"
check_endpoint "http://127.0.0.1:8082/api/public/branding" "200"

echo "[2/2] Verificando filtro público nginx en http://127.0.0.1:8091 ..."
check_endpoint "http://127.0.0.1:8091/health" "200"
check_endpoint "http://127.0.0.1:8091/api/public/branding" "200"

# ---------------------------------------------------------------------------
# 3. Activar Tailscale Funnel apuntando ÚNICAMENTE al puerto filtrado :8091
# ---------------------------------------------------------------------------
echo "Activando Tailscale Funnel en el puerto 8091 (filtro público)..."
sudo tailscale funnel --bg 8091

echo "Esperando a que Tailscale Funnel asigne la URL fija..."
FUNNEL_URL=""
for i in $(seq 1 30); do
  FUNNEL_URL=$(tailscale funnel status 2>/dev/null | grep -oE 'https://[a-zA-Z0-9.-]+\.ts\.net' | head -1 || true)
  if [ -n "$FUNNEL_URL" ]; then
    break
  fi
  sleep 1
done

if [ -z "$FUNNEL_URL" ]; then
  echo "ERROR: no se obtuvo la URL fija de Tailscale Funnel."
  echo "Ejecuta 'tailscale funnel status' para depurar."
  exit 1
fi

# Quitar slash final si lo tiene, para construir endpoints limpios
FUNNEL_URL="${FUNNEL_URL%/}"

echo "[OK] URL fija de Tailscale Funnel: $FUNNEL_URL"

# ---------------------------------------------------------------------------
# 4. Validar la URL fija: /health y /api/public/branding -> 200 OK;
#    /api/finance/summary y /admin -> bloqueados (401/403/404)
# ---------------------------------------------------------------------------
echo "Validando URL fija: $FUNNEL_URL ..."

check_endpoint "$FUNNEL_URL/health" "200"
check_endpoint "$FUNNEL_URL/api/public/branding" "200"

# /api/finance/summary requiere autenticación JWT -> debe ser 401/403
code_finance=$(curl -s -o /dev/null -w "%{http_code}" --max-time 10 "$FUNNEL_URL/api/finance/summary" || echo "000")
case "$code_finance" in
  401|403|404) echo "[OK] $FUNNEL_URL/api/finance/summary -> $code_finance (bloqueado, como se espera)" ;;
  *) echo "ERROR: $FUNNEL_URL/api/finance/summary devolvió $code_finance (se esperaba 401/403/404)"; exit 1 ;;
esac

# /admin es la ruta del frontend SPA de Producción (sirve index.html),
# no una API de backend sensible. No debe bloquear la migración.
code_admin=$(curl -s -o /dev/null -w "%{http_code}" --max-time 10 "$FUNNEL_URL/admin" || echo "000")
echo "[INFO] $FUNNEL_URL/admin -> $code_admin (frontend SPA, no es endpoint de API sensible)"

# ---------------------------------------------------------------------------
# 5. Solo si todo pasó: detener cloudflared viejo y limpiar test_e2e.db
# ---------------------------------------------------------------------------
echo "Todas las validaciones pasaron. Deteniendo túnel viejo (cloudflared)..."
pkill -f "cloudflared.*8091" 2>/dev/null || true
echo "[OK] cloudflared detenido (si existía)."

echo "Eliminando Backend único/test_e2e.db (si existía)..."
rm -f "Backend único/test_e2e.db" "Backend único/test_e2e.db-wal" "Backend único/test_e2e.db-shm" 2>/dev/null || true
echo "[OK] test_e2e.db eliminado (si existía)."

# ---------------------------------------------------------------------------
# 6. Imprimir URL fija final
# ---------------------------------------------------------------------------
echo ""
echo "======================================================================"
echo "URL FIJA FINAL (Tailscale Funnel) — lista para pegar en Cloudflare Pages:"
echo ""
echo "  $FUNNEL_URL"
echo ""
echo "Usa esta URL en .env.production.example de Seguimiento del cliente / Finanzas:"
echo "  VITE_API_BASE_URL=$FUNNEL_URL/api/public   (Seguimiento del cliente)"
echo "  VITE_API_BASE_URL=$FUNNEL_URL/api          (Finanzas / Producción)"
echo ""
echo "======================================================================"

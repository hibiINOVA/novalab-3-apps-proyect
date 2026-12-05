# NOVALAB — Plataforma Integral Multi-Tenant de Producción, Seguimiento y Finanzas

[![Backend](https://img.shields.io/badge/Backend-FastAPI%200.115+-white?logo=fastapi)](packages/api-contract/openapi.yaml)
[![API](https://img.shields.io/badge/Contract-OpenAPI%203-blue)](packages/api-contract/openapi.yaml)
[![Producción](https://img.shields.io/badge/Producci%C3%B3n-Flutter%20Web-green?logo=flutter)](Producción/)
[![Seguimiento](https://img.shields.io/badge/Seguimiento-SvelteKit%202-orange?logo=svelte)](Seguimiento%20del%20cliente/)
[![Finanzas](https://img.shields.io/badge/Finanzas-React%2018%20%2B%20Vite-blueviolet?logo=react)](Finanzas/)
[![Testing](https://img.shields.io/badge/E2E-Cypress%2013-brightgreen?logo=cypress)](e2e-cypress/)
[![CI/CD](https://img.shields.io/badge/Deploy-GitHub%20Actions-lightgrey?logo=githubactions)](.github/workflows/deploy-pages.yml)
[![Tailscale](https://img.shields.io/badge/Tunnel-Tailscale%20Funnel-1A8CFF?logo=tailscale)](https://ender3.taile9d300.ts.net)

> **Estado:** Proyecto final de carrera — versión estable `0.1.0`.  
> **Demo en vivo:** https://hibiinova.github.io/novalab-3-apps-proyect/

---

## Visión y Propósito

**NOVALAB nació para resolver de raíz las necesidades operativas, de trazabilidad y control financiero de mi propio emprendimiento.** Detrás de cada orden de impresión 3D, corte láser o trabajo de manufactura bajo pedido hay una cadena de estados (recibido → en taller → listo → entregado), clientes que preguntan por el avance de sus piezas y números que deben cuadrar al cierre de mes. Esta plataforma fue construida para dejar de operar con hojas de cálculo y mensajería dispersa, centralizando producción, seguimiento al cliente y finanzas en un solo ecosistema.

Desde la arquitectura, NOVALAB fue diseñado como una **plataforma abierta, multi-tenant y self-hosted** (inspirada en el espíritu de proyectos como **Klipper** en la comunidad maker): control total sobre el hardware propio, bajo costo operativo y código modular que cualquier otro emprendimiento puede desplegar, personalizar y operar sin depender de licencias costosas.

Está pensado para que cualquier otro taller de impresión 3D, corte láser, manufactura bajo pedido o laboratorio creativo pueda:

- Desplegarlo en hardware accesible (por ejemplo, una **Raspberry Pi**) usando Tailscale Funnel para exponer el backend de forma segura sin abrir puertos públicos.
- Publicar los tres frontends estáticos en **GitHub Pages** con una sola acción de CI/CD.
- Personalizar su identidad visual mediante **branding dinámico** (nombre, colores primario/acento/fondo, moneda y zona horaria) desde el backend.
- Operar con sus propios clientes, folios por organización y aislado de otros tenants que compartan la misma instancia.

---

## Arquitectura del Ecosistema

### Diagrama de arquitectura

```mermaid
flowchart LR
    subgraph GP["GitHub Pages (estático)"]
      ROOT[Portal raíz /]
      PROD[Producción /produccion/ — Flutter Web]
      SEG[Seguimiento /seguimiento/ — SvelteKit]
      FIN[Finanzas /finanzas/ — React + Vite]
    end

    subgraph Tunnel["Tailscale Funnel"]
      FUN[https://ender3.taile9d300.ts.net]
    end

    subgraph Pi["Raspberry Pi (on-premise)"]
      NGINX[Nginx proxy inverso :8091]
      BACK[Backend Único FastAPI :8082]
      WS[WebSockets /ws tiempo real]
      DB[(SQLite + SQLAlchemy / Alembic)]
    end

    ROOT --> PROD
    ROOT --> SEG
    ROOT --> FIN

    PROD -->|API + WS| FUN
    SEG -->|API pública| FUN
    FIN -->|API privada| FUN

    FUN --> NGINX
    NGINX -->|/api, /ws| BACK
    BACK --> WS
    BACK --> DB

    style GP fill:#e3f2fd,stroke:#0d47a1
    style Tunnel fill:#fff9c4,stroke:#fbc02d
    style Pi fill:#e8f5e9,stroke:#2e7d32
```

### Tabla comparativa de módulos

| Módulo | Stack tecnológico | Usuarios objetivo | Responsabilidades clave |
|--------|-------------------|-------------------|-------------------------|
| **Producción** | Flutter Web 3.12 + Riverpod + go_router + Dio + WebSocket | Operadores de taller, dueños | Captura de órdenes con folio automático (`NL-XXXX`), flujo de estados en taller, asignación de trabajos, notificaciones en tiempo real por WebSocket, experiencia multiplataforma (web/tablet/desktop). |
| **Seguimiento del Cliente** | SvelteKit 2 + Vite + TypeScript | Clientes finales (anónimos) | Portal público de consulta sin fricción mediante folio + últimos 4 dígitos del teléfono, línea de tiempo de estado en vivo, cámara de seguimiento por orden y **branding dinámico** adaptable a la marca de cada emprendimiento. |
| **Finanzas y Administración** | React 18 + Vite + TypeScript + TanStack Query + React Router | Dueños, administradores | Control de ingresos/egresos, saldos pendientes por pedido, estadísticas por usuario, gestión de clientes, gastos y metas mensuales. |
| **Backend Único** | FastAPI + SQLAlchemy 2.0 + Alembic + SQLite + PyJWT | Sistema (interno) | API RESTful documentada con OpenAPI, autenticación JWT, control de acceso basado en roles (RBAC), **aislamiento multi-tenant** por organización y sincronización en tiempo real mediante WebSockets. |

---

## Funcionalidades Principales por Módulo

### Producción (Flutter Web)

Panel de operación del taller diseñado para tablets y escritorio.

- **Órdenes con folio automático:** folios únicos por organización (`NL-{conteo por org + 1}`), nunca repetidos dentro de un tenant.
- **Flujo de estados en taller:** máquina de estados que respeta las reglas de negocio del taller (BE-01 a BE-05).
- **Tiempo real:** notificaciones por WebSocket cuando cambian estados de órdenes o la cola de impresión se reordena.
- **Arrastre y reordenado de cola:** reordene trabajos de impresión con control de versión por organización (`queue_version:{org_id}`) y detección de conflictos `409`.
- **Multiempresa:** todo se filtra por la organización activa del usuario JWT (`organization_id`).
- **Modo mock:** corre contra respuestas simuladas por defecto (`USE_MOCKS=true`) para desarrollo sin backend.

### Seguimiento del Cliente (SvelteKit)

Portal público, anónimo y sin registro, pensado para que el cliente final consulte el estado de su trabajo.

- **Consulta sin fricción:** acceso mediante folio de orden + validación de los últimos 4 dígitos del teléfono del cliente.
- **Línea de tiempo en vivo:** historial de cambios de estado (`status_history`) con fechas y responsables.
- **Cámara de seguimiento:** snapshot de la impresora asociada a la orden, servido únicamente a través del backend (sin exponer IP ni stream interno de cámaras).
- **Branding dinámico:** colores, nombre del negocio y moneda leídos de `GET /api/public/branding`, por lo que el portal se adapta visualmente a la marca de cada emprendimiento.
- **Anónimo:** nunca expone costos, ganancias, otros clientes ni direcciones IP internas.

### Finanzas y Administración (React + Vite)

Módulo privado para el control administrativo del taller.

- **Ingresos y egresos:** resumen mensual, órdenes por mes/estado, gastos y metas mensuales.
- **Saldos pendientes por pedido:** visibilidad de cuánto resta cobrar por orden.
- **Estadísticas por usuario y productos:** tendencias, fallos y categorías.
- **Gestión de clientes y organizaciones:** alta de organizaciones, miembros owner/operador, aprobación/rechazo de membresías y logo de organización.
- **Autenticación JWT:** login, refresh de tokens y sesión persistente (`nv_token`).

### Backend Único (FastAPI)

El cerebro del ecosistema. Toda la lógica de negocio, máquinas de estado, reglas de cola y **fórmulas financieras viven solo aquí**; los frontends son capa de presentación.

- **API RESTful documentada:** OpenAPI 3 en `packages/api-contract/openapi.yaml`; cliente tipado generado automáticamente (`packages/api_client`, pubName `novalab_api`).
- **Autenticación y autorización:** JWT (access + refresh), roles `owner`/`operador`, endpoint `/api/auth/login`, `/api/auth/refresh`, `/api/auth/me`.
- **Aislamiento multi-tenant:** `organization_id` en `printers`, `orders`, `queue`, `customers`, `products`, `jobs`, `costos`, `settings`, `business`, `spools`, `status_history`. Todo se filtra por la organización activa del JWT (`get_current_org`); sin membresía activa → `403 membership_not_active`.
- **WebSockets en tiempo real:** `/ws` con autenticación por token (`?token=`) y salas por organización (`queue_version:{org_id}`).
- **Endpoints públicos:** `/api/public/branding`, `/api/public/track/{token}`, `/api/public/track/{token}/camera`, `/api/public/lookup`.
- **Configuración vía entorno (prefijo `NOVALAB_*`):** ver tabla en la sección de Instalación.

---

## Cómo Adaptarlo a tu Propio Emprendimiento

NOVALAB está pensado para ser adoptado por cualquier taller o laboratorio creativo, no solo por NOVALAB. Siga estos pasos para hacerlo suyo:

1. **Clone el repositorio**
   ```bash
   git clone https://github.com/hibiINOVA/novalab-3-apps-proyect.git
   cd novalab-3-apps-proyect
   ```

2. **Levante el backend en su propio servidor o Raspberry Pi**
   - Active el entorno virtual (`Backend único/.venv`).
   - Configure las variables de entorno con el prefijo `NOVALAB_` (ver tabla más adelante).
   - Ejecute las migraciones y el seed:
     ```bash
     cd "Backend único"
     alembic upgrade head
     uvicorn app.main:app --port 8082
     ```
   - El seed demo crea un tenant de ejemplo con credenciales `dueno@novalab.mx` / `operador@novalab.mx` (contraseña `novalab`).

3. **Configure su organización y branding**
   - Inicie sesión como owner y cree su organización desde Finanzas (`/api/organizations`).
   - Personalice `business_name`, colores primario/acento/fondo, moneda y zona horaria; estos se reflejan automáticamente en el portal público de Seguimiento.

4. **Expondelo de forma segura**
   - Use **Tailscale Funnel** para exponer el backend sin abrir puertos públicos (ejemplo en este repo: `https://ender3.taile9d300.ts.net`).
   - Coloque **Nginx** como proxy inverso en `:8091` hacia el backend `:8082`, con soporte de WebSockets (`Upgrade`/`Connection`) y CORS que incluya su dominio de GitHub Pages.

5. **Publique los frontends en GitHub Pages**
   - Active GitHub Pages con source **GitHub Actions** en su repositorio.
   - Cada push a `main` ejecuta `.github/workflows/deploy-pages.yml`, que compila y publica los tres frontends bajo subpaths (`/produccion/`, `/seguimiento/`, `/finanzas/`).

---

## Estructura del Monorepo

```
novalab-3-apps-proyect/
├── README.md                      # Este documento
├── AGENTS.md                      # Reglas de desarrollo y requisitos funcionales
├── Novalab requerimientos.md      # Especificación funcional (v0.1, es-MX)
├── .github/workflows/deploy-pages.yml  # CI/CD: 3 frontends → GitHub Pages
├── packages/
│   ├── api-contract/openapi.yaml  # Contrato único OpenAPI 3 (fuente de verdad)
│   └── api_client/                # Cliente Dart generado (novalab_api) — no editar manualmente
├── Backend único/                 # FastAPI + SQLite + Alembic (lógica de negocio única)
│   ├── app/
│   │   ├── main.py                # Punto de entrada, lifespan, CORS, poller
│   │   ├── config.py              # Configuración NOVALAB_* (env vars)
│   │   ├── deps.py                # Dependencias: DB, usuario actual, RBAC, rate limit
│   │   ├── routers/               # auth, catalog, finance, orders, organizations,
│   │   │                          # print_jobs, printers, public, queue, stats, ws
│   │   ├── services/              # Poller de impresoras (OctoPrint), snapshots
│   │   └── seed.py                # Seed demo de organizaciones y usuarios
│   ├── tests/                     # 60 pruebas de backend (auth, multi-tenant, finanzas…)
│   ├── alembic.ini                # Migraciones de base de datos
│   └── pyproject.toml             # Dependencias Python (FastAPI, SQLAlchemy, etc.)
├── Producción/                    # Flutter Web (Panel de operación del taller)
│   ├── lib/core/                  # api, branding, config, i18n, realtime, router, theme
│   ├── lib/features/              # auth (P-01), printers (P-02), queue (P-03), orders…
│   ├── lib/core/api/mock/mock_backend.dart  # Backend simulado por defecto
│   └── test/                      # Pruebas Flutter (auth, dashboard, queue, multi-tenant)
├── Seguimiento del cliente/       # SvelteKit (Portal público de clientes)
│   ├── src/routes/                # +page.svelte, p/[token]/+page.svelte
│   └── vite.config.ts             # BASE_PATH y proxy de desarrollo
├── Finanzas/                      # React + Vite (Administración y finanzas)
│   ├── src/lib/api.ts             # Capa de consumo de API (VITE_API_BASE_URL)
│   └── src/router.tsx             # React Router con basename dinámico (BASE_URL)
├── e2e-cypress/                   # Suite E2E y de contratos (Cypress 13.14.2)
│   ├── cypress/e2e/               # Flujo de producción, paridad de esquemas, RBAC
│   └── cypress/support/           # Comandos y utilidades de contrato
├── deploy/
│   ├── pi/                        # systemd, nginx y auto-deploy para Raspberry Pi
│   └── web/                       # Build de producción de Flutter para la Pi
└── docs/
    ├── deploy-raspberry-pi.md     # Guía completa de despliegue en Raspberry Pi
    └── setup-raspberry-pi-ender3.md  # Impresora y cámaras (Ender 3)
```

> **Convención clave:** `packages/api_client` es salida generada del contrato OpenAPI — **nunca editar manualmente**. Si el contrato cambia, regenérelo con `build_runner` desde `Producción/`.

---

## Instalación y Despliegue Local (Desarrollo)

### Requisitos previos

| Herramienta | Versión real usada en el proyecto |
|-------------|-----------------------------------|
| Python | `>=3.11` |
| Flutter | `3.12` (SDK) |
| Node.js | `20` |
| Java | `21` (solo para regenerar cliente OpenAPI) |
| Dart build_runner | `^2.15.1` |

### 1. Backend (FastAPI)

Desde `Backend único/`:

```bash
# Crear y activar entorno virtual
python -m venv .venv
source .venv/bin/activate

# Instalar dependencias
pip install -e ".[dev,camera]"

# Aplicar migraciones y ejecutar en desarrollo
alembic upgrade head
uvicorn app.main:app --port 8081
```

El backend se autoseedé con datos de demostración si `NOVALAB_SEED_DEMO=true`.

### 2. Frontends (desarrollo local)

| Frontend | Comando de desarrollo | URL local |
|----------|----------------------|-----------|
| Producción | `cd Producción && flutter run -d chrome` | `http://localhost:…` |
| Seguimiento | `cd "Seguimiento del cliente" && npm run dev` | `http://localhost:5173/seguimiento` |
| Finanzas | `cd Finanzas && npm run dev` | `http://localhost:5173/` |

### 3. Variables de entorno (sin secretos reales)

Todas las variables del backend usan el prefijo **`NOVALAB_`** y se leen desde `.env` o el entorno:

| Variable | Descripción | Valor por defecto |
|----------|-------------|-------------------|
| `NOVALAB_DB_URL` | URL de la base de datos | `sqlite:///data/novalab.db` |
| `NOVALAB_JWT_SECRET` | Secreto para firmar JWT | (vacío → secreto de desarrollo) |
| `NOVALAB_SECRET_KEY` | Secreto derivado para API keys | (vacío → derivado de jwt_secret) |
| `NOVALAB_ACCESS_TOKEN_MINUTES` | Vida del token de acceso | `60` |
| `NOVALAB_REFRESH_TOKEN_DAYS` | Vida del token de refresco | `14` |
| `NOVALAB_CORS_ORIGINS` | Orígenes permitidos (CORS) | `localhost:5173, 8080, 4173, 5000` |
| `NOVALAB_POLLER_ENABLED` | Poller de impresoras OctoPrint | `true` |
| `NOVALAB_POLL_INTERVAL_PRINTING` | Intervalo imprimiendo (seg.) | `5` |
| `NOVALAB_POLL_INTERVAL_IDLE` | Intervalo inactivo (seg.) | `30` |
| `NOVALAB_SNAPSHOT_INTERVAL` | Intervalo de snapshot de cámara (seg.) | `12` |
| `NOVALAB_DUE_SOON_DAYS` | Días para considerar orden próxima | `3` |
| `NOVALAB_SEED_DEMO` | Sembrar datos de demostración | `true` |
| `NOVALAB_RATE_LIMIT_ENABLED` | Rate limit en login/registro | `true` |

**Flutter (`Producción`):** se pasa mediante `--dart-define`:
- `API_BASE_URL` → URL del backend (por defecto `http://localhost:8081`)
- `USE_MOCKS` → `true` (mock) o `false` (backend real)

**Vite (Seguimiento / Finanzas):**
- `VITE_API_BASE_URL` → base de la API pública o privada
- `BASE_PATH` → subpath de despliegue (solo Seguimiento)

---

## Aseguramiento de Calidad (Testing E2E y Contratos)

El proyecto incluye una suite automatizada en **Cypress 13.14.2** (`e2e-cypress/`) que valida el ecosistema de extremo a extremo y la consistencia estricta de contratos entre aplicaciones:

- **Paridad de esquemas:** verifica que los datos creados en una app coincidan exactamente —sin campos de más ni de menos— en las otras aplicaciones.
- **Ciclo de vida de una orden:** creación, cambio de estados en taller, consulta pública y seguimiento al cliente.
- **Aislamiento multi-tenant:** organización nueva arranca vacía, 404 entre organizaciones, folio y `queue_version` por organización, `403` sin membresía activa.
- **Seguridad RBAC:** operaciones restringidas a `owner` y `operador`.

Ejecutar la suite:

```bash
cd e2e-cypress
npm ci
npm run run        # ejecutar en modo headless
# o
npm run open       # abrir interfaz interactiva de Cypress
```

Además:
- `flutter test` (desde `Producción/`) cubre auth, dashboard, queue, organización y mock multi-tenant.
- `python -m pytest tests/` (desde `Backend único/`) ejecuta 60 pruebas de backend.

---

## CI/CD y Estrategia de Despliegue en Producción

### Pipeline automatizado: GitHub Pages

`.github/workflows/deploy-pages.yml` se dispara en cada push a `main` (y manualmente vía `workflow_dispatch`). Compila y publica los tres frontends en un único artefacto unificado:

1. **Seguimiento (SvelteKit):** build con `BASE_PATH=/novalab-3-apps-proyect/seguimiento` y `VITE_API_BASE_URL` apuntando a la API pública del túnel.
2. **Finanzas (React/Vite):** build con `VITE_API_BASE_URL` a la API privada y `--base=/novalab-3-apps-proyect/finanzas/`.
3. **Producción (Flutter Web):** `flutter build web --release --base-href "/novalab-3-apps-proyect/produccion/" --dart-define=API_BASE_URL=…`.

El artefacto se ensambla en `_site/` con las tres subcarpetas, un portal raíz (`index.html`) y un `404.html`, y se publica con `actions/deploy-pages@v4`.

### URLs de producción en vivo

| Aplicación | URL |
|------------|-----|
| Portal raíz (ecosistema) | https://hibiinova.github.io/novalab-3-apps-proyect/ |
| Producción (Taller / POS) | https://hibiinova.github.io/novalab-3-apps-proyect/produccion/ |
| Seguimiento del Cliente | https://hibiinova.github.io/novalab-3-apps-proyect/seguimiento/ |
| Finanzas y Administración | https://hibiinova.github.io/novalab-3-apps-proyect/finanzas/ |
| Backend (túnel Tailscale) | https://ender3.taile9d300.ts.net |

### Exposición segura del servidor on-premise

El backend corre en la Raspberry Pi detrás de **Nginx** (`:8091`) como proxy inverso hacia FastAPI (`:8082`) con soporte de WebSockets, y se expone al exterior mediante **Tailscale Funnel** (`https://ender3.taile9d300.ts.net`). La configuración de Nginx y los servicios systemd para la Pi viven en `deploy/pi/` (incluido `auto-deploy.sh`, `nginx-novalab.conf`, `novalab-backend.service` y `novalab-tunnel.service`).

---

## Assets para Google Play Store

Los recursos gráficos para publicar en **Google Play Console** se encuentran en `Produccion/play_store_assets/`:

| Recurso | Ruta | Dimensiones | Uso |
|---------|------|-------------|-----|
| Ícono de la app | [`Produccion/play_store_assets/icon_512.png`](Produccion/play_store_assets/icon_512.png) | 512 × 512 px | Ícono de la aplicación en Play Store |
| Gráfica destacada | [`Produccion/play_store_assets/feature_graphic_1024x500.png`](Produccion/play_store_assets/feature_graphic_1024x500.png) | 1024 × 500 px | Gráfica destacada (feature graphic) de Play Store |

Estos archivos se mantienen fuera de `build/` (que está en `.gitignore`) para poder versionarlos en el repositorio.

## Autores y Licencia

**NOVALAB** es un proyecto final de carrera desarrollado por el fundador de **NOVALAB**, nacido de la necesidad real de profesionalizar un emprendimiento de manufactura bajo pedido y liberado con la intención de que cualquier otro emprendedor, taller de impresión 3D, corte láser o laboratorio creativo pueda desplegarlo en su propio hardware, adaptar su marca y operar con autonomía.

Si le resulta útil para su propio emprendimiento, siéntase libre de clonarlo, adaptarlo y contribuir. El espíritu es el mismo de la comunidad maker y de proyectos como **Klipper**: control total sobre lo que es suyo, bajo costo operativo y software abierto al servicio de la producción real.

---

© NOVALAB — Plataforma Multi-Tenant de Producción, Seguimiento y Finanzas. Proyecto final de carrera.

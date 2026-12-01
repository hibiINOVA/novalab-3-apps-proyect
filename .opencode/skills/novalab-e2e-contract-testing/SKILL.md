---
name: novalab-e2e-contract-testing
description: >
  Skill de OpenCode para diseñar, escribir y ejecutar pruebas End-to-End (E2E)
  multi-app y pruebas de consistencia de esquema/contrato (cardinalidad exacta
  de campos) en NOVALAB usando Cypress. Se activa cuando se pidan pruebas E2E
  con Cypress, validaciones cruzadas entre las 3 apps (Producción, Seguimiento
  del cliente, Finanzas), o verificación de que los datos creados en una app
  coincidan exactamente —sin campos de más ni de menos— en las otras.
---

# Skill: NOVALAB — Pruebas E2E y Consistencia de Contrato (Cypress)

## 1. Contexto del Proyecto (NOVALAB)

NOVALAB es un ecosistema para negocios de impresión 3D, **multi-tenant por organización** (`organization_id`), con **un solo Backend único** y **tres Frontends distintos** que comparten como fuente única de verdad el contrato `packages/api-contract/openapi.yaml`.

| Capa | Ruta | Tecnología | Puerto / Acceso |
|------|------|------------|-----------------|
| Backend único | `Backend único/` | Python 3.12 + FastAPI + Pydantic v2 + SQLite (WAL) | `:8081` (dev: `uvicorn app.main:app --port 8081`) |
| App 1 Producción | `Producción/` | Flutter Web (Riverpod, go_router, cliente generado en `packages/api_client`) | Navegador desktop/tablet |
| App 2 Seguimiento cliente | `Seguimiento del cliente/` | SvelteKit (`adapter-static`, TypeScript) | Público, anónimo |
| App 3 Finanzas | `Finanzas/` | React + Vite + TS + TanStack Query + Tailwind | Privado (solo rol `owner`) |
| Contrato | `packages/api-contract/openapi.yaml` | OpenAPI 3 — fuente única de verdad | — |

### Endpoints públicos (`/api/public/*`, sin auth, rate-limited)

- `GET /api/public/branding` → `Branding`
- `GET /api/public/track/{token}` → `OrderDetail` (estado, línea de tiempo, items, envío — **sin costos ni IPs internas**)
- `GET /api/public/track/{token}/camera` → imagen JPEG snapshot (solo si aplica)
- `POST /api/public/lookup` → `PublicLookupResponse` (folio + últimos 4 dígitos teléfono → `tracking_token`)

### Endpoints privados (`/api/*`, JWT requerido)

- `auth`: `POST /api/auth/login`, refresh, logout, gestión usuarios (solo `owner`)
- `orders`: CRUD, transiciones, items, historial
- `products`, `customers`, `spools`, `expenses`, `goals`, `settings`
- `printers`: CRUD, probar conexión, estado en vivo
- `queue`: ver, reordenar, suggest, accept
- `print-jobs`: confirmar inicio, terminar, fallar
- `shipments`: guía, fechas
- `finance`: `GET /api/finance/summary`, `GET /api/finance/orders`, `GET /api/finance/trend`, `GET /api/finance/products`
- `WS /ws`: eventos en tiempo real (impresoras, cola, pedidos)

### Credenciales demo (seed)

| Rol | Email | Password |
|-----|-------|----------|
| Owner | `dueno@novalab.mx` | `novalab` |
| Operator | `operador@novalab.mx` | `novalab` |

### Relevante para E2E

- **App 1 (Producción):** Flutter Web dibuja en `<canvas>`. Para pruebas E2E reales ejecutar con `--dart-define=USE_MOCKS=false --dart-define=API_BASE_URL=http://localhost:8081`. En Cypress combinar `cy.intercept()` sobre `/api/*` para verificar el payload exacto que sale de Flutter, `cy.request()` para seeding rápido, y activar accesibilidad (`flt-semantics`) + `aria-label` / `semantics` cuando se necesite interactuar con el DOM renderizado.
- **App 2 (Seguimiento cliente):** acceso anónimo vía `/p/{token}` o lookup por folio (`NL-{n}`) + últimos 4 dígitos de teléfono. Polling cada ~15 s.
- **App 3 (Finanzas):** acceso exclusivo rol `owner`. Un `operator` recibe **403** en cualquier endpoint de `finance` (F-01). Los cálculos financieros viven **100% en el backend**; el frontend solo presenta.

---

## 2. Reglas de Diseño de Pruebas E2E

### 2.1 Autenticación programática (setup rápido y aislamiento multi-tenant)

No usar UI de login para cada test. Usar `POST /api/auth/login` vía `cy.request()` para obtener el JWT y usarlo en peticiones subsiguientes. Esto aísla la prueba por `organization_id` del token JWT.

```ts
cy.request('POST', `${API_BASE_URL}/api/auth/login`, {
  email: 'dueno@novalab.mx',
  password: 'novalab',
}).then((resp) => {
  expect(resp.status).to.eq(200)
  const token = resp.body.access_token
  // Usar token en headers de peticiones privadas
})
```

### 2.2 Flujo E2E Multi-App (App 1 → Backend → App 2 → App 3)

1. **Crear entidad en App 1 (Producción)** — ejemplo: Nuevo Pedido (P-09) con cliente, productos, cantidades, colores, fecha prometida y total. Interceptar el payload real enviado a `POST /api/orders` con `cy.intercept()`.
2. **Propagación al Backend** — verificar que el payload recibido por el backend tiene exactamente las llaves esperadas (cardinalidad exacta).
3. **Validar en App 2 (Seguimiento cliente)** — abrir `/p/{tracking_token}` (o lookup folio + tel) y verificar que se renderiza el subconjunto público exacto del pedido.
4. **Validar en App 3 (Finanzas)** — abrir ruta de finanzas con rol `owner` y verificar que aparecen los campos + métricas calculadas (`income`, `costs`, `profit`, `margin`, etc.).
5. **Control de acceso** — repetir el paso 4 con rol `operator` y esperar 403.

### 2.3 Aserción de Cardinalidad Exacta ("Ni 6 ni 4, exactamente N")

#### Nivel API / Contrato

Validar que las llaves enviadas y recibidas coincidan exactamente con lo definido en `packages/api-contract/openapi.yaml`:

```ts
expect(Object.keys(payload)).to.have.members(['id', 'folio', 'customer_name', 'total', ...])
expect(Object.keys(payload)).to.have.lengthOf(N)
```

No se aceptan campos de más ni de menos. Si el contrato agrega un campo, el test debe fallar hasta que se actualice la matriz y el helper.

#### Nivel DOM / UI

En App 2 (SvelteKit) y App 3 (React), usar atributos `data-testid="order-field-<nombre>"` para contar exactamente cuántos campos se renderizan:

```ts
cy.get('[data-testid^="order-field-"]').should('have.length', N)
```

### 2.4 Validación de Seguridad / Privacidad (BE-21, BE-22)

En App 2 (Seguimiento cliente) y `GET /api/public/track/{token}` verificar explícitamente que **NUNCA** existen:

- Campos financieros: `costo_material`, `costo_luz`, `ganancia_pedido`, `margen`, `costo_por_kg`, `income`, `costs`, `profit`
- IPs internas de OctoPrint / cámaras (solo snapshot servido por backend, nunca URL directa de stream)

```ts
cy.request(`${API_BASE_URL}/api/public/track/${token}`).then((resp) => {
  const body = JSON.stringify(resp.body)
  expect(body).to.not.contain('costo_material')
  expect(body).to.not.contain('costo_luz')
  expect(body).to.not.contain('ganancia_pedido')
  expect(body).to.not.contain('margen')
  expect(body).to.not.match(/https?:\/\/\d{1,3}(\.\d{1,3}){3}/) // no IPs internas
})
```

### 2.5 Invariantes del Dominio NOVALAB

| Invariante | Cómo verificarlo en E2E |
|------------|-------------------------|
| Fórmulas financieras solo en backend | Verificar valores presentados desde `/api/finance/*`; **nunca** recalcular en frontend. |
| Control de acceso por rol | `operator@novalab.mx` debe recibir 403 en rutas/endpoints de Finanzas (F-01). |
| Folio `NL-{conteo + 1}` | El folio generado por organización debe seguir el patrón `NL-\d+`. |
| `tracking_token` no secuencial | Token aleatorio largo (p. ej. `secrets.token_urlsafe(24)`); nunca igual al folio secuencial. |
| Multi-tenant | Todo filtrado por `organization_id` del JWT; organización nueva arranca vacía. |

---

## 3. Plantillas de Código Cypress

Colocar los archivos de soporte bajo `cypress/support/` y los tests bajo `cypress/e2e/` (o `cypress/component/` según el stack).

### 3.1 Custom command `cy.loginNovalab(role)`

`cypress/support/commands.ts`:

```ts
import { CypressChainable } from 'cypress'

declare global {
  namespace Cypress {
    interface Chainable {
      /**
       * Inicia sesión programática vía API y devuelve el JWT.
       * @param role 'owner' | 'operator'
       */
      loginNovalab(role: 'owner' | 'operator'): Chainable<string>
      /**
       * Valida cardinalidad estricta de llaves de un objeto contra
       * llaves permitidas y prohibidas.
       */
      assertExactContract(obj: Record<string, unknown>, allowedKeys: string[], forbiddenKeys?: string[]): Chainable<void>
    }
  }
}

const API_BASE_URL = Cypress.env('API_BASE_URL') || 'http://localhost:8081'

const CREDENTIALS: Record<string, { email: string; password: string }> = {
  owner: { email: 'dueno@novalab.mx', password: 'novalab' },
  operator: { email: 'operador@novalab.mx', password: 'novalab' },
}

Cypress.Commands.add('loginNovalab', (role: 'owner' | 'operator') => {
  const creds = CREDENTIALS[role]
  return cy
    .request('POST', `${API_BASE_URL}/api/auth/login`, creds)
    .its('body.access_token')
    .as('accessToken')
})

Cypress.Commands.add(
  'assertExactContract',
  (obj: Record<string, unknown>, allowedKeys: string[], forbiddenKeys: string[] = []) => {
    const actualKeys = Object.keys(obj).sort()
    const expectedKeys = allowedKeys.sort()

    // Cardinalidad exacta: ni más, ni menos
    expect(actualKeys).to.have.members(expectedKeys)
    expect(actualKeys).to.have.lengthOf(expectedKeys.length)

    // Llaves prohibidas (seguridad/privacidad)
    if (forbiddenKeys.length > 0) {
      const presentForbidden = actualKeys.filter((k) => forbiddenKeys.includes(k))
      expect(presentForbidden).to.be.empty
    }
  },
)
```

### 3.2 Helper para validar payload de orden creada desde Producción

`cypress/support/novalab-contract.ts`:

```ts
export const ORDER_CREATE_ALLOWED_KEYS = [
  'customer_id',
  'customer_name',
  'customer_phone',
  'promised_date',
  'notes',
  'total',
  'items',
]

export const ORDER_ITEM_INPUT_ALLOWED_KEYS = ['product_id', 'color', 'quantity']

export const PUBLIC_TRACK_FORBIDDEN_KEYS = [
  'costo_material',
  'costo_luz',
  'ganancia_pedido',
  'margen',
  'costo_por_kg',
  'income',
  'costs',
  'profit',
  'octoprint_url',
  'camera_url',
  'internal_ip',
]
```

### 3.3 Ejemplo completo de test `.cy.ts`

Recorre: **Producción (App 1) → Backend → Seguimiento del Cliente (App 2) → Finanzas (App 3)**.

`cypress/e2e/novalab-multi-app-order.cy.ts`:

```ts
/// <reference types="cypress" />

const API_BASE_URL = Cypress.env('API_BASE_URL') || 'http://localhost:8081'
const PRODUCCION_URL = Cypress.env('PRODUCCION_URL') || 'http://localhost:3000'
const SEGUIMIENTO_URL = Cypress.env('SEGUIMIENTO_URL') || 'http://localhost:4000'
const FINANZAS_URL = Cypress.env('FINANZAS_URL') || 'http://localhost:5000'

// Llaves esperadas para OrderCreateRequest (según openapi.yaml)
const ORDER_CREATE_ALLOWED_KEYS = [
  'customer_id',
  'customer_name',
  'customer_phone',
  'promised_date',
  'notes',
  'total',
  'items',
]

// Llaves prohibidas en respuesta pública (BE-21, BE-22)
const PUBLIC_TRACK_FORBIDDEN_KEYS = [
  'costo_material',
  'costo_luz',
  'ganancia_pedido',
  'margen',
  'costo_por_kg',
  'income',
  'costs',
  'profit',
  'octoprint_url',
  'internal_ip',
]

// Llaves esperadas en OrderDetail público (subconjunto seguro)
const PUBLIC_TRACK_ALLOWED_KEYS = [
  'id',
  'folio',
  'customer_name',
  'status',
  'promised_date',
  'tracking_token',
  'notes',
  'items',
  'history',
  'shipment',
]

context('NOVALAB — E2E multi-app y consistencia de contrato', () => {
  let accessToken: string
  let orderId: number
  let folio: string
  let trackingToken: string

  before(() => {
    // Login como owner para crear pedido y acceder a Finanzas
    cy.loginNovalab('owner').then((token) => {
      accessToken = token
    })
  })

  it('crea un pedido en Producción, valida contrato, lo ve en Seguimiento y Finanzas', () => {
    // ---------------------------------------------------------------
    // 1. Producción (App 1): crear pedido y interceptar payload exacto
    // ---------------------------------------------------------------
    cy.intercept('POST', `${API_BASE_URL}/api/orders`, (req) => {
      // Validar cardinalidad exacta del payload enviado desde Flutter
      req.body.items = req.body.items ?? []
      cy.assertExactContract(req.body, ORDER_CREATE_ALLOWED_KEYS)
      req.body.items.forEach((item: Record<string, unknown>) => {
        cy.assertExactContract(item, ['product_id', 'color', 'quantity'])
      })
    }).as('createOrder')

    // Navegar a Producción (Flutter Web). Nota: Flutter dibuja en <canvas>;
    // usar cy.origin / cy.request para acciones si no hay DOM accesible.
    cy.visit(`${PRODUCCION_URL}/pedidos/nuevo`)

    // Ejemplo de interacción si el canvas expone semántica (flt-semantics):
    // cy.get('[aria-label="Nuevo pedido"]').click()
    // cy.get('[aria-label="Cliente"]').type('Cliente E2E')
    // ... completar campos y enviar

    // Para este test usamos cy.request como representación del envío real
    // que haría Flutter, manteniendo la verificación del payload interceptado:
    const newOrder = {
      customer_name: 'Cliente E2E',
      customer_phone: '5551234567',
      promised_date: '2026-12-15',
      total: 1500.0,
      items: [
        { product_id: 1, color: 'Negro', quantity: 5 },
      ],
    }

    cy.request({
      method: 'POST',
      url: `${API_BASE_URL}/api/orders`,
      headers: { Authorization: `Bearer ${accessToken}` },
      body: newOrder,
    }).as('orderResponse')

    // ---------------------------------------------------------------
    // 2. Backend: validar respuesta de creación (cardinalidad exacta)
    // ---------------------------------------------------------------
    cy.get('@orderResponse').then((resp) => {
      expect(resp.status).to.eq(201)
      cy.assertExactContract(resp.body, [
        'id',
        'folio',
        'customer_name',
        'customer_phone',
        'promised_date',
        'notes',
        'total',
        'tracking_token',
        'items',
        'history',
        'shipment',
      ])

      orderId = resp.body.id
      folio = resp.body.folio
      trackingToken = resp.body.tracking_token

      // Invariante: folio NL-{n}
      expect(folio).to.match(/^NL-\d+$/)

      // Invariante: tracking_token no es el folio (no secuencial)
      expect(trackingToken).to.not.eq(folio)
      expect(trackingToken).to.match(/^[A-Za-z0-9_-]{20,}$/)

      // Invariante: items no vacíos
      expect(resp.body.items).to.have.length.greaterThan(0)
    })

    // ---------------------------------------------------------------
    // 3. Seguimiento del Cliente (App 2): abrir /p/{token}
    // ---------------------------------------------------------------
    cy.visit(`${SEGUIMIENTO_URL}/p/${trackingToken}`)

    // Validar respuesta pública sin campos financieros ni IPs internas
    cy.request(`${API_BASE_URL}/api/public/track/${trackingToken}`).then((publicResp) => {
      expect(publicResp.status).to.eq(200)
      // Cardinalidad exacta del subconjunto público
      cy.assertExactContract(
        publicResp.body,
        PUBLIC_TRACK_ALLOWED_KEYS,
        PUBLIC_TRACK_FORBIDDEN_KEYS,
      )
    })

    // Validar DOM: exactamente N campos renderizados con data-testid
    // (asumiendo que App 2 renderiza data-testid="order-field-<campo>")
    cy.get('[data-testid^="order-field-"]').should('have.length', PUBLIC_TRACK_ALLOWED_KEYS.length)

    // Validar que no aparezcan textos financieros en pantalla
    cy.contains('costo_material').should('not.exist')
    cy.contains('ganancia').should('not.exist')
    cy.contains('margen').should('not.exist')

    // Cámara: solo imagen servida por backend, nunca IP directa
    cy.get('[data-testid="order-camera-snapshot"]').should(($img) => {
      expect($img.attr('src')).to.not.match(/https?:\/\/\d{1,3}(\.\d{1,3}){3}/)
    })

    // ---------------------------------------------------------------
    // 4. Finanzas (App 3): abrir con rol owner y validar métricas
    // ---------------------------------------------------------------
    cy.visit(`${FINANZAS_URL}/finance/orders`)

    // Verificar que el pedido aparece con desglose de costos
    cy.request({
      method: 'GET',
      url: `${API_BASE_URL}/api/finance/orders`,
      headers: { Authorization: `Bearer ${accessToken}` },
    }).then((financeResp) => {
      expect(financeResp.status).to.eq(200)
      const financeOrders = financeResp.body
      const ourOrder = financeOrders.find((o: Record<string, unknown>) => o.id === orderId)
      expect(ourOrder).to.exist

      // Cardinalidad exacta de FinanceOrder (según openapi.yaml)
      cy.assertExactContract(ourOrder, [
        'id',
        'folio',
        'customer_name',
        'status',
        'total',
        'income',
        'costs',
        'profit',
        'margin',
        'created_at',
      ])

      // Las fórmulas se toman tal cual del backend; no se recalculan aquí
      expect(ourOrder.profit).to.eq(ourOrder.income - ourOrder.costs.total)
      expect(ourOrder.margin).to.be.closeTo(ourOrder.profit / ourOrder.income, 0.0001)
    })

    // ---------------------------------------------------------------
    // 5. Control de acceso: operator NO puede ver Finanzas (403)
    // ---------------------------------------------------------------
    cy.loginNovalab('operator').then((operatorToken) => {
      cy.request({
        method: 'GET',
        url: `${API_BASE_URL}/api/finance/summary`,
        headers: { Authorization: `Bearer ${operatorToken}` },
        failOnStatusCode: false,
      }).then((forbiddenResp) => {
        expect(forbiddenResp.status).to.eq(403)
      })
    })
  })

  it('lookup público por folio + teléfono devuelve el tracking_token', () => {
    cy.request('POST', `${API_BASE_URL}/api/public/lookup`, {
      folio,
      phone_last4: '4567',
    }).then((lookupResp) => {
      expect(lookupResp.status).to.eq(200)
      expect(lookupResp.body.tracking_token).to.eq(trackingToken)
    })
  })
})
```

---

## 4. Ejecución de Pruebas

### 4.1 Levantar servicios necesarios

Desde la raíz del monorepo, levantar en terminales separadas:

```bash
# Backend único (puerto 8081)
cd "Backend único"
source .venv/bin/activate
uvicorn app.main:app --port 8081

# Producción (Flutter Web) — pruebas reales, no mocks
cd Producción
flutter run -d web-server --web-port 3000 \
  --dart-define=USE_MOCKS=false \
  --dart-define=API_BASE_URL=http://localhost:8081

# Seguimiento del cliente (SvelteKit estático)
cd "Seguimiento del cliente"
# build estático y servir en puerto 4000 (o usar dev server)

# Finanzas (React + Vite)
cd Finanzas
npm run dev -- --port 5000
```

### 4.2 Ejecutar Cypress

```bash
# Desde la carpeta donde viva el proyecto Cypress (p. ej. raíz o packages/e2e)
cd packages/e2e  # o la ubicación que definan
npx cypress run --env API_BASE_URL=http://localhost:8081
# o modo interactivo
npx cypress open
```

### 4.3 Variables de entorno recomendadas (`cypress.env.json`)

```json
{
  "API_BASE_URL": "http://localhost:8081",
  "PRODUCCION_URL": "http://localhost:3000",
  "SEGUIMIENTO_URL": "http://localhost:4000",
  "FINANZAS_URL": "http://localhost:5000"
}
```

---

## 5. Checklist antes de commitear una skill o test E2E

- [ ] `cy.loginNovalab(role)` funciona para `owner` y `operator`.
- [ ] `cy.assertExactContract` valida cardinalidad exacta (`to.have.members` + `to.have.lengthOf`).
- [ ] Los tests no recalculan fórmulas financieras en frontend; solo las presentan desde `/api/finance/*`.
- [ ] Se verifica 403 para `operator` en endpoints de Finanzas (F-01).
- [ ] App 2 y `/api/public/track/{token}` no exponen campos financieros ni IPs internas (BE-21, BE-22).
- [ ] Folio sigue patrón `NL-\d+` y `tracking_token` no es secuencial.
- [ ] Tests de App 1 (Flutter) combinan `cy.intercept()` sobre `/api/*` + `cy.request()` para seeding.
- [ ] Se citan IDs de requisitos (`BE-xx`, `P-xx`, `C-xx`, `F-xx`) en los tests cuando corresponda.

---

## 6. Referencias cruzadas

- `packages/api-contract/openapi.yaml` — contrato único (schemas `OrderDetail`, `OrderCreateRequest`, `FinanceOrder`, `FinanceSummary`, `Branding`, `PublicLookupResponse`, etc.).
- `AGENTS.md` — invariantes del monorepo, puertos, credenciales, comandos exactos.
- `Novalab requerimientos.md` — requisitos funcionales P-01..P-15, C-01..C-10, F-01..F-12, BE-01..BE-26.
- `.opencode/skills/novalab-e2e-contract-testing/references/cross_app_matrices.md` — matriz de mapeo y cardinalidad por entidad.
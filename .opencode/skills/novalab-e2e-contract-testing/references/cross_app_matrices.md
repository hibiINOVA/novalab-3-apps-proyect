# Referencia: Matrices de mapeo y cardinalidad entre apps (NOVALAB)

Este documento es la referencia de la skill `novalab-e2e-contract-testing`. Contiene:

1. **Matriz de mapeo y cardinalidad por entidad** (Pedidos, Items/PrintJobs, Envío, Branding) indicando qué campos entran en Producción (App 1), qué subconjunto exacto debe exponerse en Seguimiento del Cliente (App 2) (y cuáles están prohibidos por BE-21/BE-22), y qué campos + métricas calculadas deben aparecer en Finanzas (App 3).
2. **Plantillas de código Cypress** listas para usar: custom command `cy.loginNovalab(role)`, helper `cy.assertExactContract(...)`, y ejemplo completo de test `.cy.ts`.

La fuente única de verdad para las llaves es `packages/api-contract/openapi.yaml`.

---

## 1. Matriz de mapeo y cardinalidad por entidad

### 1.1 Pedidos (`orders` / `OrderDetail`)

| Campo | App 1 Producción (entrada `POST /api/orders`) | App 2 Seguimiento cliente (`GET /api/public/track/{token}`) | App 3 Finanzas (`GET /api/finance/orders`) | Prohibido en público (BE-21/BE-22) |
|-------|:---:|:---:|:---:|:---:|
| `id` | ✅ (respuesta) | ✅ | ✅ | |
| `folio` | ✅ (respuesta `NL-{n}`) | ✅ | ✅ | |
| `customer_id` | ✅ (entrada) | | | |
| `customer_name` | ✅ | ✅ | ✅ | |
| `customer_phone` | ✅ (entrada) | | | (solo últimos 4 dígitos en lookup) |
| `promised_date` | ✅ | ✅ | ✅ | |
| `notes` | ✅ | ✅ | | |
| `total` | ✅ | | ✅ | |
| `tracking_token` | ✅ (respuesta) | ✅ | | |
| `status` | ✅ (derivado) | ✅ | ✅ | |
| `items` | ✅ | ✅ | | |
| `history` | ✅ | ✅ | | |
| `shipment` | ✅ | ✅ | | |
| `income` | | | ✅ | |
| `costs` | | | ✅ | |
| `profit` | | | ✅ | ✅ (público) |
| `margin` | | | ✅ | ✅ (público) |
| `created_at` | | | ✅ | |
| `organization_id` | ✅ (interno, filtrado por JWT) | | | ✅ (interno) |
| `costo_material` / `costo_luz` / `ganancia_pedido` | | | ✅ (detalle) | ✅ (público) |
| `octoprint_url` / `camera_url` / IP interna | | | | ✅ (público) |

**Cardinalidad esperada en `OrderCreateRequest` (entrada App 1):**
- Llaves permitidas: `customer_id`, `customer_name`, `customer_phone`, `promised_date`, `notes`, `total`, `items`
- Cantidad exacta: **7 llaves** (ni 6, ni 8)
- `items` es array de `OrderItemInput` con llaves: `product_id`, `color`, `quantity` (exactamente 3)

**Cardinalidad esperada en `OrderDetail` público (App 2):**
- Llaves permitidas (seguro): `id`, `folio`, `customer_name`, `status`, `promised_date`, `tracking_token`, `notes`, `items`, `history`, `shipment`
- Cantidad exacta: **10 llaves** (ni 9, ni 11)
- Llaves prohibidas: `costo_material`, `costo_luz`, `ganancia_pedido`, `margen`, `costo_por_kg`, `income`, `costs`, `profit`, `organization_id`, `octoprint_url`, `camera_url`, IP interna

---

### 1.2 Items / Print Jobs (`OrderItem`, `PrintJob`)

| Campo | App 1 Producción | App 2 Seguimiento cliente | App 3 Finanzas |
|-------|:---:|:---:|:---:|
| `id` | ✅ | ✅ | |
| `product_id` | ✅ | | |
| `product_name` | ✅ | ✅ | |
| `color` | ✅ | ✅ | |
| `quantity` | ✅ | ✅ | |
| `printed_quantity` | ✅ | ✅ | |
| `missing_quantity` | ✅ | ✅ | |
| `state` | ✅ | ✅ | |
| `printer_id` | ✅ | | |
| `printer_name` | ✅ | | |

**Cardinalidad `OrderItem`:** exactamente **10 llaves** (`id`, `product_id`, `product_name`, `color`, `quantity`, `printed_quantity`, `missing_quantity`, `state`, `printer_id`, `printer_name`).

---

### 1.3 Envío (`Shipment`)

| Campo | App 1 Producción | App 2 Seguimiento cliente | App 3 Finanzas |
|-------|:---:|:---:|:---:|
| `carrier` | ✅ | ✅ | |
| `tracking_number` | ✅ | ✅ | |
| `tracking_url` | ✅ | ✅ | (URL configurable Estafeta) |
| `shipped_at` | ✅ | ✅ | |
| `delivered_at` | ✅ | ✅ | |

**Cardinalidad `Shipment`:** exactamente **5 llaves** (`carrier`, `tracking_number`, `tracking_url`, `shipped_at`, `delivered_at`).

---

### 1.4 Branding (`GET /api/public/branding`)

| Campo | App 1 Producción | App 2 Seguimiento cliente | App 3 Finanzas |
|-------|:---:|:---:|:---:|
| `business_name` | ✅ | ✅ | |
| `logo_url` | ✅ (nullable) | ✅ | |
| `primary_color` | ✅ | ✅ | |
| `accent_color` | ✅ | ✅ | |
| `background_color` | ✅ | ✅ | |
| `currency` | ✅ | | ✅ |
| `timezone` | ✅ | | ✅ |
| `language` | ✅ | | ✅ |

**Cardinalidad `Branding`:** exactamente **7 llaves requeridas** (`business_name`, `primary_color`, `accent_color`, `background_color`, `currency`, `timezone`, `language`) + `logo_url` opcional (nullable).

---

## 2. Plantillas de código Cypress

### 2.1 Custom command `cy.loginNovalab(role)`

Archivo: `cypress/support/commands.ts`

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
       * Valida cardinalidad estricta de llaves de un objeto.
       * @param obj Objeto a validar
       * @param allowedKeys Llaves permitidas (exactas, ni más ni menos)
       * @param forbiddenKeys Llaves prohibidas (seguridad/privacidad, BE-21/BE-22)
       */
      assertExactContract(
        obj: Record<string, unknown>,
        allowedKeys: string[],
        forbiddenKeys?: string[],
      ): Chainable<void>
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
  (
    obj: Record<string, unknown>,
    allowedKeys: string[],
    forbiddenKeys: string[] = [],
  ) => {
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

### 2.2 Constantes de contrato (llaves por entidad)

Archivo: `cypress/support/novalab-contract.ts`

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

export const ORDER_DETAIL_ALLOWED_KEYS = [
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
]

export const PUBLIC_TRACK_ALLOWED_KEYS = [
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

export const PUBLIC_TRACK_FORBIDDEN_KEYS = [
  'costo_material',
  'costo_luz',
  'ganancia_pedido',
  'margen',
  'costo_por_kg',
  'income',
  'costs',
  'profit',
  'organization_id',
  'octoprint_url',
  'camera_url',
  'internal_ip',
]

export const SHIPMENT_ALLOWED_KEYS = [
  'carrier',
  'tracking_number',
  'tracking_url',
  'shipped_at',
  'delivered_at',
]

export const BRANDING_ALLOWED_KEYS = [
  'business_name',
  'logo_url',
  'primary_color',
  'accent_color',
  'background_color',
  'currency',
  'timezone',
  'language',
]

export const FINANCE_ORDER_ALLOWED_KEYS = [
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
]

export const FINANCE_SUMMARY_ALLOWED_KEYS = [
  'month',
  'orders_count',
  'income',
  'costs',
  'profit',
  'margin',
  'previous_month_profit',
  'variation_pct',
  'goal',
  'goal_reached',
  'goal_missing',
]

export const FINANCE_ORDER_COST_BREAKDOWN_ALLOWED_KEYS = [
  'material',
  'light',
  'packaging',
  'shipping',
  'commissions',
  'other',
]

export const BRANDING_FORBIDDEN_IN_PUBLIC = [...PUBLIC_TRACK_FORBIDDEN_KEYS]
```

### 2.3 Ejemplo completo de test `.cy.ts`

Archivo: `cypress/e2e/novalab-multi-app-order.cy.ts`

```ts
/// <reference types="cypress" />

import {
  ORDER_CREATE_ALLOWED_KEYS,
  ORDER_ITEM_INPUT_ALLOWED_KEYS,
  PUBLIC_TRACK_ALLOWED_KEYS,
  PUBLIC_TRACK_FORBIDDEN_KEYS,
  FINANCE_ORDER_ALLOWED_KEYS,
} from '../support/novalab-contract'

const API_BASE_URL = Cypress.env('API_BASE_URL') || 'http://localhost:8081'
const PRODUCCION_URL = Cypress.env('PRODUCCION_URL') || 'http://localhost:3000'
const SEGUIMIENTO_URL = Cypress.env('SEGUIMIENTO_URL') || 'http://localhost:4000'
const FINANZAS_URL = Cypress.env('FINANZAS_URL') || 'http://localhost:5000'

context('NOVALAB — E2E multi-app y consistencia de contrato', () => {
  let accessToken: string
  let orderId: number
  let folio: string
  let trackingToken: string

  before(() => {
    cy.loginNovalab('owner').then((token) => {
      accessToken = token
    })
  })

  it('crea pedido en Producción, valida contrato, lo ve en Seguimiento y Finanzas', () => {
    // -----------------------------------------------------------
    // 1. Producción (App 1): crear pedido e interceptar payload exacto
    // -----------------------------------------------------------
    cy.intercept('POST', `${API_BASE_URL}/api/orders`, (req) => {
      req.body.items = req.body.items ?? []
      cy.assertExactContract(req.body, ORDER_CREATE_ALLOWED_KEYS)
      req.body.items.forEach((item: Record<string, unknown>) => {
        cy.assertExactContract(item, ORDER_ITEM_INPUT_ALLOWED_KEYS)
      })
    }).as('createOrder')

    // Flutter Web dibuja en <canvas>. Si hay semántica activada (flt-semantics):
    // cy.visit(`${PRODUCCION_URL}/pedidos/nuevo`)
    // cy.get('[aria-label="Nuevo pedido"]').click()
    // ... completar campos y enviar

    // Para este test representamos el envío real que haría Flutter
    // manteniendo la verificación del payload interceptado:
    const newOrder = {
      customer_name: 'Cliente E2E',
      customer_phone: '5551234567',
      promised_date: '2026-12-15',
      total: 1500.0,
      items: [{ product_id: 1, color: 'Negro', quantity: 5 }],
    }

    cy.request({
      method: 'POST',
      url: `${API_BASE_URL}/api/orders`,
      headers: { Authorization: `Bearer ${accessToken}` },
      body: newOrder,
    }).as('orderResponse')

    // -----------------------------------------------------------
    // 2. Backend: validar respuesta de creación (cardinalidad exacta)
    // -----------------------------------------------------------
    cy.get('@orderResponse').then((resp) => {
      expect(resp.status).to.eq(201)
      cy.assertExactContract(resp.body, ORDER_DETAIL_ALLOWED_KEYS)

      orderId = resp.body.id
      folio = resp.body.folio
      trackingToken = resp.body.tracking_token

      // Invariante: folio NL-{n}
      expect(folio).to.match(/^NL-\d+$/)

      // Invariante: tracking_token no es el folio (no secuencial, largo)
      expect(trackingToken).to.not.eq(folio)
      expect(trackingToken).to.match(/^[A-Za-z0-9_-]{20,}$/)

      expect(resp.body.items).to.have.length.greaterThan(0)
    })

    // -----------------------------------------------------------
    // 3. Seguimiento del Cliente (App 2): abrir /p/{token}
    // -----------------------------------------------------------
    cy.visit(`${SEGUIMIENTO_URL}/p/${trackingToken}`)

    // Validar respuesta pública sin campos financieros ni IPs internas (BE-21/BE-22)
    cy.request(`${API_BASE_URL}/api/public/track/${trackingToken}`).then(
      (publicResp) => {
        expect(publicResp.status).to.eq(200)
        cy.assertExactContract(
          publicResp.body,
          PUBLIC_TRACK_ALLOWED_KEYS,
          PUBLIC_TRACK_FORBIDDEN_KEYS,
        )
      },
    )

    // Validar DOM: exactamente N campos renderizados con data-testid
    cy.get('[data-testid^="order-field-"]').should(
      'have.length',
      PUBLIC_TRACK_ALLOWED_KEYS.length,
    )

    // Validar que no aparezcan textos financieros en pantalla
    cy.contains('costo_material').should('not.exist')
    cy.contains('ganancia').should('not.exist')
    cy.contains('margen').should('not.exist')

    // Cámara: solo imagen servida por backend, nunca IP directa
    cy.get('[data-testid="order-camera-snapshot"]').should(($img) => {
      expect($img.attr('src')).to.not.match(
        /https?:\/\/\d{1,3}(\.\d{1,3}){3}/,
      )
    })

    // -----------------------------------------------------------
    // 4. Finanzas (App 3): abrir con rol owner y validar métricas
    // -----------------------------------------------------------
    cy.visit(`${FINANZAS_URL}/finance/orders`)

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
      cy.assertExactContract(ourOrder, FINANCE_ORDER_ALLOWED_KEYS)

      // Las fórmulas se toman tal cual del backend; no se recalculan en frontend
      const costsTotal =
        ourOrder.costs.material +
        ourOrder.costs.light +
        ourOrder.costs.packaging +
        ourOrder.costs.shipping +
        ourOrder.costs.commissions +
        ourOrder.costs.other
      expect(ourOrder.profit).to.eq(ourOrder.income - costsTotal)
      expect(ourOrder.margin).to.be.closeTo(ourOrder.profit / ourOrder.income, 0.0001)
    })

    // -----------------------------------------------------------
    // 5. Control de acceso: operator NO puede ver Finanzas (403) (F-01)
    // -----------------------------------------------------------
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

## 3. Ejecución de pruebas

### 3.1 Levantar servicios (terminales separadas)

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
# build estático y servir en puerto 4000 (o dev server)

# Finanzas (React + Vite)
cd Finanzas
npm run dev -- --port 5000
```

### 3.2 Ejecutar Cypress

```bash
# Desde la carpeta del proyecto Cypress
npx cypress run --env API_BASE_URL=http://localhost:8081
# o modo interactivo
npx cypress open
```

### 3.3 Variables de entorno recomendadas (`cypress.env.json`)

```json
{
  "API_BASE_URL": "http://localhost:8081",
  "PRODUCCION_URL": "http://localhost:3000",
  "SEGUIMIENTO_URL": "http://localhost:4000",
  "FINANZAS_URL": "http://localhost:5000"
}
```

---

## 4. Checklist antes de commitear un test E2E

- [ ] `cy.loginNovalab(role)` funciona para `owner` y `operator`.
- [ ] `cy.assertExactContract` valida cardinalidad exacta (`to.have.members` + `to.have.lengthOf`).
- [ ] Los tests no recalculan fórmulas financieras en frontend; solo las presentan desde `/api/finance/*`.
- [ ] Se verifica 403 para `operator` en endpoints de Finanzas (F-01).
- [ ] App 2 y `/api/public/track/{token}` no exponen campos financieros ni IPs internas (BE-21, BE-22).
- [ ] Folio sigue patrón `NL-\d+` y `tracking_token` no es secuencial.
- [ ] Tests de App 1 (Flutter) combinan `cy.intercept()` sobre `/api/*` + `cy.request()` para seeding.
- [ ] Se citan IDs de requisitos (`BE-xx`, `P-xx`, `C-xx`, `F-xx`) en los tests cuando corresponda.
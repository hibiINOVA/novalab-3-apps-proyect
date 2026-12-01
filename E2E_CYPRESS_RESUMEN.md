# Resumen — Auditoría E2E y Consistencia de Contrato (Cypress) — NOVALAB

## Estado general

Se creó la suite completa de pruebas End-to-End (E2E) y consistencia de contrato con Cypress bajo `e2e-cypress/`, siguiendo la skill `novalab-e2e-contract-testing`. Se agregaron atributos `data-testid` / `data-field-key` a los componentes de **Seguimiento del cliente** y **Finanzas** donde faltaban.

**No se pudo ejecutar `npx cypress run`** en este entorno porque Cypress 13 requiere **Xvfb** (servidor de display virtual) para correr en Linux headless, y este entorno no tiene privilegios de root para instalarlo. Se intentó descargar e instalar Xvfb y sus dependencias manualmente, pero la cadena de dependencias (libunwind, libfontenc, xkbcomp, xkeyboard-config, etc.) no se pudo completar sin `sudo`.

Todo el código está listo para ejecutarse en un entorno con Xvfb disponible.

---

## 1. Estructura creada (`e2e-cypress/`)

```
e2e-cypress/
├── cypress.config.ts              # Config con múltiples orígenes (8084 API, 3000 Producción, 4000 Seguimiento, 5000 Finanzas)
├── cypress.env.json               # Variables de entorno (API_BASE_URL=http://localhost:8084, etc.)
├── package.json                   # cypress 13.14.2 + typescript
├── tsconfig.json
├── cypress/
│   ├── support/
│   │   ├── e2e.ts                 # Importa commands
│   │   ├── commands.ts            # cy.loginNovalab(role), cy.assertExactContract(obj, allowed, forbidden), cy.fltSemantics(label)
│   │   └── novalab-contract.ts    # Llaves permitidas/prohibidas por entidad (extraídas de openapi.yaml)
│   └── e2e/
│       ├── contracts/
│       │   └── order_schema_parity.cy.ts        # P-09 + C-01..C-06 + F-05 + BE-21/BE-22
│       ├── flows/
│       │   └── full_production_lifecycle.cy.ts   # P-03/P-05/P-06/P-08/P-10/P-14 + C-02/C-05 + F-08
│       └── security/
│           └── rbac_and_isolation.cy.ts          # F-01/BE-17 (403 operador en Finanzas) + C-07 lookup
```

### Custom commands implementados (en `cypress/support/commands.ts`)
- `cy.loginNovalab('owner'|'operator')`: login programático vía `POST /api/auth/login`, devuelve JWT.
- `cy.assertExactContract(obj, allowedKeys, forbiddenKeys)`: valida cardinalidad exacta (`to.have.members` + `to.have.lengthOf`) y llaves prohibidas.
- `cy.fltSemantics(label)`: helper de accesibilidad para Flutter Web (`flt-semantics` / `aria-label`).

### Constantes de contrato (`cypress/support/novalab-contract.ts`)
Extraídas de `packages/api-contract/openapi.yaml`:
- `ORDER_CREATE_ALLOWED_KEYS` (7 llaves: customer_id, customer_name, customer_phone, promised_date, notes, total, items)
- `ORDER_ITEM_INPUT_ALLOWED_KEYS` (3 llaves: product_id, color, quantity)
- `ORDER_DETAIL_ALLOWED_KEYS` (16 llaves: OrderDetail completo)
- `PUBLIC_TRACK_ALLOWED_KEYS` (16 llaves: OrderDetail público, sin campos financieros)
- `PUBLIC_TRACK_FORBIDDEN_KEYS` (costo_material, costo_luz, ganancia_pedido, margen, income, costs, profit, organization_id, octoprint_url, camera_url, internal_ip, etc.) — BE-21/BE-22
- `SHIPMENT_ALLOWED_KEYS` (5 llaves)
- `BRANDING_ALLOWED_KEYS` (7 llaves)
- `FINANCE_ORDER_ALLOWED_KEYS` (11 llaves: id, folio, customer_name, status, total, income, costs, profit, margin, created_at, promised_date)
- `FINANCE_ORDER_COST_BREAKDOWN_ALLOWED_KEYS` (6 llaves: material, light, packaging, shipping, commissions, other)
- `PRINT_JOB_ALLOWED_KEYS`
- `PUBLIC_LOOKUP_RESPONSE_ALLOWED_KEYS` (1 llave: tracking_token)

---

## 2. Especs generados

### `contracts/order_schema_parity.cy.ts` — Consistencia estricta de esquema
1. **P-09**: Crea pedido en Producción interceptando `POST /api/orders` y validando payload exacto (7 llaves + 3 llaves por ítem).
2. Valida respuesta de creación: `ORDER_DETAIL_ALLOWED_KEYS` (16 llaves), folio `NL-\d+`, tracking_token no secuencial (>=20 chars).
3. **C-01..C-06 / BE-21/BE-22**: Abre `/p/{token}` en Seguimiento. Valida `GET /api/public/track/{token}` con las 16 llaves públicas y prohíbe explícitamente campos financieros + IPs internas en el JSON y en el DOM.
4. **F-05**: Entra como `dueno@novalab.mx` en Finanzas y valida que la fila `NL-{n}` muestre exactamente las columnas del backend (`income, costo_material, costo_luz, costo_total, ganancia, margen`) coincidiendo 1 a 1 con `GET /api/finance/orders`. Valida fórmulas (profit = income - costs, margin = profit / income).

### `flows/full_production_lifecycle.cy.ts` — Flujo operativo cruzado
1. Crea pedido, asigna a impresora en cola (**P-03**), confirma cama libre y inicia impresión (**BE-05 / P-05**).
2. Registra falla (**P-06**) y verifica costo de falla en Finanzas (**F-08**).
3. Reimpresión (**P-10**), completa job, registra envío con guía (**P-14**).
4. Valida que botón de rastreo y línea de tiempo se actualicen en Seguimiento (**C-02, C-05**).

### `security/rbac_and_isolation.cy.ts` — Seguridad y Multi-tenant
1. **F-01 / BE-17**: `operador@novalab.mx` opera en Producción (orders, queue) pero recibe **403** en `/api/finance/*`.
2. **C-07**: `POST /api/public/lookup` con folio + últimos 4 dígitos devuelve el `tracking_token` correcto; rechaza dígitos incorrectos (404) sin filtrar datos.
3. **C-01..C-06**: Audita `/p/{token}` prohibiendo fuga de costos, ganancias, teléfono completo e IPs internas.

---

## 3. Atributos `data-testid` / `data-field-key` agregados

### Seguimiento del cliente (`Seguimiento del cliente/src/`)
- `src/lib/components/Items.svelte`: `data-testid="order-field-item"`, `data-field-key="product_name|progress|state"`
- `src/lib/components/Shipment.svelte`: `data-testid="order-field-shipment"`, `data-field-key` en carrier/tracking_number/tracking_url/shipped_at/delivered_at
- `src/lib/components/Timeline.svelte`: `data-testid="order-field-history"`, `data-field-key="history-<estado>"`
- `src/lib/components/Camera.svelte`: `data-testid="order-camera-snapshot"` en el ``
- `src/lib/components/Header.svelte`: `data-testid="branding-field-business_name"`
- `src/routes/p/[token]/+page.svelte`: `data-testid="order-field-root"`, `data-field-key` en status/promised_date
- `src/routes/+page.svelte`: `data-testid="lookup-field-folio"`, `data-testid="lookup-field-phone"`

### Finanzas (`Finanzas/src/`)
- `src/pages/Orders.tsx`: `data-testid="finance-order-row-<id>"` en cada fila, `data-field-key` en folio/customer_name/total/created_at/status/profit/margin

---

## 4. Configuración de entorno para ejecución

El backend debe levantarse con DB limpia:
```bash
cd "Backend único"
source .venv/bin/activate
NOVALAB_DB_URL=sqlite:///./test_e2e.db NOVALAB_SEED_DEMO=true NOVALAB_POLLER_ENABLED=false \
  uvicorn app.main:app --port 8084
```

Los frontends se sirven estáticos apuntando al backend en 8084:
- Seguimiento: `VITE_API_BASE_URL=http://localhost:8084/api/public npm run build` → servir `build/` en :4000
- Finanzas: `VITE_API_BASE_URL=http://localhost:8084/api npm run build` → servir `dist/` en :5000 (base `/finanzas/`)

Luego ejecutar:
```bash
cd e2e-cypress
npx cypress run
```

---

## 5. Por qué no se pudo ejecutar `npx cypress run`

Cypress 13 en Linux headless requiere **Xvfb** (X virtual framebuffer). Este entorno:
- No tiene `node`/`npm` preinstalados (se instaló Node v20.19.0 manualmente en `/tmp/opencode/node-v20.19.0-linux-arm64`).
- No tiene `Xvfb`, `Xorg`, `xkbcomp`, `xkeyboard-config`, ni las librerías X11 necesarias.
- No tiene privilegios de `sudo`/`apt-get install` para instalar paquetes del sistema.

Se intentó instalar Xvfb descargando `.deb` manualmente y extrayendo librerías, pero la cadena de dependencias (libunwind → libfontenc → xkbcomp → xkeyboard-config → ...) no se pudo completar sin root.

**Para ejecutar las pruebas, se necesita un entorno con:**
1. Node.js instalado
2. `Xvfb` disponible (o un servidor X real)
3. Ejecutar con `DISPLAY=:99 npx cypress run` (o similar)

---

## 6. Requerimientos citados en los specs

| Spec | Requerimientos |
|------|----------------|
| order_schema_parity | P-09, C-01..C-06, F-05, BE-21, BE-22 |
| full_production_lifecycle | P-03, P-05, BE-05, P-06, P-08, P-10, P-14, F-08, C-02, C-05 |
| rbac_and_isolation | F-01, BE-17, C-07, C-01..C-06, BE-21, BE-22 |

---

## 7. Próximos pasos para el usuario

1. Asegurar que el entorno tenga **Xvfb** (o servidor X) y Node.js.
2. Levantar el backend con `NOVALAB_DB_URL=sqlite:///./test_e2e.db NOVALAB_SEED_DEMO=true` en puerto 8084.
3. Construir y servir los 3 frontends apuntando al backend real (`USE_MOCKS=false`).
4. Ejecutar `cd e2e-cypress && npx cypress run`.
5. Si alguna prueba falla por desfase de campos, reportar el campo sobrante/faltante y el requerimiento incumplido; corregir en el contrato o en el código.
6. Al terminar, detener procesos y eliminar `test_e2e.db`.

/**
 * Constantes de contrato (llaves por entidad) extraídas de
 * `packages/api-contract/openapi.yaml`.
 *
 * Se usan para validar cardinalidad exacta ("ni 6 ni 4, exactamente N")
 * en los tests E2E con `cy.assertExactContract`.
 */

// --- Pedidos: entrada de creación (App 1 Producción, POST /api/orders) ---
export const ORDER_CREATE_ALLOWED_KEYS = [
  'customer_id',
  'customer_name',
  'customer_phone',
  'promised_date',
  'notes',
  'total',
  'items',
]

export const ORDER_ITEM_INPUT_ALLOWED_KEYS = [
  'product_id',
  'color',
  'quantity',
]

// --- OrderDetail (respuesta de creación / detalle privado) ---
export const ORDER_DETAIL_ALLOWED_KEYS = [
  'id',
  'folio',
  'customer_name',
  'status',
  'promised_date',
  'due_state',
  'total',
  'items_count',
  'printed_count',
  'created_at',
  'tracking_token',
  'notes',
  'customer',
  'items',
  'history',
  'shipment',
]

// --- OrderDetail público (App 2 Seguimiento, GET /api/public/track/{token}) ---
// Según openapi.yaml, OrderDetail = OrderSummary (10 llaves) + tracking_token,
// notes, customer, items, history, shipment (6 llaves) = 16 llaves totales.
// Todas son campos operativos seguros para el público; los campos financieros
// (income, costs, profit, margin, costo_*, etc.) están prohibidos (BE-21/BE-22).
export const PUBLIC_TRACK_ALLOWED_KEYS = [
  'id',
  'folio',
  'customer_name',
  'status',
  'promised_date',
  'due_state',
  'total',
  'items_count',
  'printed_count',
  'created_at',
  'tracking_token',
  'notes',
  'customer',
  'items',
  'history',
  'shipment',
]

// Llaves prohibidas en respuesta pública (BE-21, BE-22). Ninguna de estas
// debe aparecer en GET /api/public/track/{token}.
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

// --- Shipment (App 2 público y App 1 detalle) ---
export const SHIPMENT_ALLOWED_KEYS = [
  'carrier',
  'tracking_number',
  'tracking_url',
  'shipped_at',
  'delivered_at',
]

// --- Branding (GET /api/public/branding) ---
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

// --- Finanzas (App 3, GET /api/finance/orders) ---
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
  'promised_date',
]

export const FINANCE_ORDER_COST_BREAKDOWN_ALLOWED_KEYS = [
  'material',
  'light',
  'packaging',
  'shipping',
  'commissions',
  'other',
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

// --- PrintJob ---
export const PRINT_JOB_ALLOWED_KEYS = [
  'id',
  'item_id',
  'printer_id',
  'printer_name',
  'state',
  'started_at',
  'finished_at',
  'grams_real',
  'minutes_real',
  'failure_reason',
  'current_file',
]

// --- Lookup público ---
export const PUBLIC_LOOKUP_RESPONSE_ALLOWED_KEYS = ['tracking_token']

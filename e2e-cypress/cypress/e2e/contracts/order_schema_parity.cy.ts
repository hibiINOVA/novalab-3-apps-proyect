/// <reference types="cypress" />

import {
  ORDER_CREATE_ALLOWED_KEYS,
  ORDER_ITEM_INPUT_ALLOWED_KEYS,
  ORDER_DETAIL_ALLOWED_KEYS,
  PUBLIC_TRACK_ALLOWED_KEYS,
  PUBLIC_TRACK_FORBIDDEN_KEYS,
  FINANCE_ORDER_ALLOWED_KEYS,
  FINANCE_ORDER_COST_BREAKDOWN_ALLOWED_KEYS,
} from '../../support/novalab-contract'

const API_BASE_URL =
  Cypress.env('API_BASE_URL') || 'http://localhost:8084'
const SEGUIMIENTO_URL =
  Cypress.env('SEGUIMIENTO_URL') || 'http://localhost:4000'
const FINANZAS_URL = Cypress.env('FINANZAS_URL') || 'http://localhost:5000'

context('NOVALAB — Consistencia estricta de esquema (order_schema_parity)', () => {
  it('P-09: crea un pedido en Producción, valida payload exacto y lo replica en Seguimiento y Finanzas', () => {
    // 1. Login como owner (token guardado como alias ownerToken)
    cy.loginNovalab('owner')

    // 2. Crear un pedido como owner
    cy.get('@ownerToken').then((token) => {
      cy.request({
        method: 'POST',
        url: `${API_BASE_URL}/api/orders`,
        headers: { Authorization: `Bearer ${token}` },
        body: {
          customer_name: 'Cliente E2E Paridad',
          customer_phone: '5551234567',
          promised_date: '2026-12-15',
          notes: 'Pedido de prueba E2E',
          total: 1500.0,
          items: [{ product_id: 1, color: 'Negro', quantity: 5 }],
        },
      }).as('createOrder')
    })

    // 3. Validar payload de creación exacto (ORDER_DETAIL_ALLOWED_KEYS)
    cy.get('@createOrder').then((resp) => {
      expect(resp.status).to.eq(201)
      cy.assertExactContract(resp.body, ORDER_DETAIL_ALLOWED_KEYS)

      const trackingToken = resp.body.tracking_token
      const folio = resp.body.folio

      expect(folio).to.match(/^NL-\d+$/)
      expect(trackingToken).to.not.eq(folio)
      expect(trackingToken).to.match(/^[A-Za-z0-9_-]{20,}$/)
      expect(resp.body.items).to.have.length.greaterThan(0)

      // Guardar trackingToken para usarlo en Seguimiento
      cy.wrap(trackingToken).as('trackingToken')

      // 5. Auditar respuesta pública: GET /api/public/track/{token} (BE-21/BE-22)
      cy.request(`${API_BASE_URL}/api/public/track/${trackingToken}`).as(
        'publicTrack',
      )
    })

    // 6. Validar respuesta pública (JSON)
    cy.get('@publicTrack').then((publicResp) => {
      expect(publicResp.status).to.eq(200)
      cy.assertExactContract(
        publicResp.body,
        PUBLIC_TRACK_ALLOWED_KEYS,
        PUBLIC_TRACK_FORBIDDEN_KEYS,
      )
      const bodyJson = JSON.stringify(publicResp.body)
      expect(bodyJson).to.not.contain('costo_material')
      expect(bodyJson).to.not.contain('costo_luz')
      expect(bodyJson).to.not.contain('ganancia')
      expect(bodyJson).to.not.contain('margen')
      expect(bodyJson).to.not.contain('income')
      expect(bodyJson).to.not.contain('costs')
      expect(bodyJson).to.not.contain('profit')
      expect(bodyJson).to.not.match(/https?:\/\/\d{1,3}(\.\d{1,3}){3}/)
    })

    // 7. Finanzas (App 3): verificar fila del folio (F-05) mediante la API privada
    cy.get('@ownerToken').then((token) => {
      cy.request({
        method: 'GET',
        url: `${API_BASE_URL}/api/finance/orders`,
        headers: { Authorization: `Bearer ${token}` },
      }).as('financeOrders')
    })

    // 9. Validar fila del pedido en Finanzas y fórmulas
    cy.get('@financeOrders').then((financeResp) => {
      expect(financeResp.status).to.eq(200)
      const financeOrders = financeResp.body

      cy.get('@createOrder').then((createResp) => {
        const orderId = createResp.body.id
        const ourOrder = financeOrders.find(
          (o: Record<string, unknown>) => o.id === orderId,
        )
        expect(ourOrder).to.exist

        cy.assertExactContract(ourOrder, FINANCE_ORDER_ALLOWED_KEYS)

        cy.assertExactContract(
          (ourOrder as Record<string, unknown>).costs as Record<string, unknown>,
          FINANCE_ORDER_COST_BREAKDOWN_ALLOWED_KEYS,
        )

        const costsTotal =
          (ourOrder as Record<string, unknown>).costs.material +
          (ourOrder as Record<string, unknown>).costs.light +
          (ourOrder as Record<string, unknown>).costs.packaging +
          (ourOrder as Record<string, unknown>).costs.shipping +
          (ourOrder as Record<string, unknown>).costs.commissions +
          (ourOrder as Record<string, unknown>).costs.other
        expect((ourOrder as Record<string, unknown>).profit).to.eq(
          (ourOrder as Record<string, unknown>).income - costsTotal,
        )
        expect((ourOrder as Record<string, unknown>).margin).to.be.closeTo(
          (ourOrder as Record<string, unknown>).profit /
            (ourOrder as Record<string, unknown>).income,
          0.0001,
        )
      })
    })
  })
})

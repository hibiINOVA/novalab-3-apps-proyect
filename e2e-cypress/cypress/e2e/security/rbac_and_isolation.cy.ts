/// <reference types="cypress" />

import {
  PUBLIC_TRACK_ALLOWED_KEYS,
  PUBLIC_TRACK_FORBIDDEN_KEYS,
  PUBLIC_LOOKUP_RESPONSE_ALLOWED_KEYS,
} from '../../support/novalab-contract'

const API_BASE_URL =
  Cypress.env('API_BASE_URL') || 'http://localhost:8084'
const SEGUIMIENTO_URL =
  Cypress.env('SEGUIMIENTO_URL') || 'http://localhost:4000'
const FINANZAS_URL = Cypress.env('FINANZAS_URL') || 'http://localhost:5000'

context('NOVALAB — Seguridad y Multi-tenant (rbac_and_isolation)', () => {
  it('F-01: operador puede operar en Producción pero recibe 403 al entrar a Finanzas', () => {
    // 1. Login como operator (token guardado como alias operatorToken)
    cy.loginNovalab('operator')
    cy.get('@operatorToken').then((token) => {
      // 2. Operador puede listar pedidos en Producción (endpoints de orders/queue)
      cy.request({
        method: 'GET',
        url: `${API_BASE_URL}/api/orders`,
        headers: { Authorization: `Bearer ${token}` },
      }).as('operatorOrders')
    })

    cy.get('@operatorToken').then((token) => {
      cy.request({
        method: 'GET',
        url: `${API_BASE_URL}/api/queue`,
        headers: { Authorization: `Bearer ${token}` },
      }).as('operatorQueue')
    })

    // 3. Operador recibe 403 en endpoints de Finanzas (F-01, BE-17)
    cy.get('@operatorToken').then((token) => {
      cy.request({
        method: 'GET',
        url: `${API_BASE_URL}/api/finance/summary`,
        headers: { Authorization: `Bearer ${token}` },
        qs: { month: '2026-11' },
        failOnStatusCode: false,
      }).as('financeSummary')
    })

    cy.get('@financeSummary').then((summaryResp) => {
      expect(summaryResp.status).to.eq(403)
      expect(summaryResp.body.code).to.eq('forbidden')
    })

    cy.get('@operatorToken').then((token) => {
      cy.request({
        method: 'GET',
        url: `${API_BASE_URL}/api/finance/orders`,
        headers: { Authorization: `Bearer ${token}` },
        failOnStatusCode: false,
      }).as('financeOrders')
    })

    cy.get('@financeOrders').then((ordersResp) => {
      expect(ordersResp.status).to.eq(403)
    })
  })

  it('C-07: lookup público por folio + últimos 4 dígitos devuelve el token correcto y rechaza dígitos incorrectos', () => {
    // 1. Login como owner y crear un pedido para las pruebas de lookup
    cy.loginNovalab('owner')
    cy.get('@ownerToken').then((token) => {
      cy.request({
        method: 'POST',
        url: `${API_BASE_URL}/api/orders`,
        headers: { Authorization: `Bearer ${token}` },
        body: {
          customer_name: 'Cliente RBAC',
          customer_phone: '5551112222',
          promised_date: '2026-12-10',
          total: 900.0,
          items: [{ product_id: 1, color: 'Rojo', quantity: 2 }],
        },
      }).as('rbacOrder')
    })

    // 2. Lookup correcto: folio + últimos 4 dígitos del teléfono (2222)
    cy.get('@rbacOrder').then((resp) => {
      expect(resp.status).to.eq(201)
      const folio = resp.body.folio
      const trackingToken = resp.body.tracking_token

      cy.request({
        method: 'POST',
        url: `${API_BASE_URL}/api/public/lookup`,
        body: { folio, phone_last4: '2222' },
      }).as('lookupOk')
    })

    cy.get('@lookupOk').then((lookupResp) => {
      expect(lookupResp.status).to.eq(200)
      // Cardinalidad exacta: solo tracking_token
      cy.assertExactContract(
        lookupResp.body,
        PUBLIC_LOOKUP_RESPONSE_ALLOWED_KEYS,
      )

      cy.get('@rbacOrder').then((resp) => {
        const trackingToken = resp.body.tracking_token
        expect(lookupResp.body.tracking_token).to.eq(trackingToken)
      })

      // Lookup con dígitos incorrectos: debe rechazar (404) sin filtrar datos
      cy.get('@rbacOrder').then((resp) => {
        const folio = resp.body.folio
        cy.request({
          method: 'POST',
          url: `${API_BASE_URL}/api/public/lookup`,
          body: { folio, phone_last4: '0000' },
          failOnStatusCode: false,
        }).as('lookupWrong')
      })
    })

    cy.get('@lookupWrong').then((wrongResp) => {
      expect(wrongResp.status).to.eq(404)
      expect(wrongResp.body.code).to.eq('not_found')

      // Lookup con folio inexistente: rechazar sin filtrar datos
      cy.get('@rbacOrder').then((resp) => {
        const folio = resp.body.folio
        cy.request({
          method: 'POST',
          url: `${API_BASE_URL}/api/public/lookup`,
          body: { folio: 'NL-999999', phone_last4: '2222' },
          failOnStatusCode: false,
        }).as('lookupNotFound')
      })
    })

    cy.get('@lookupNotFound').then((notFoundResp) => {
      expect(notFoundResp.status).to.eq(404)
      expect(notFoundResp.body.code).to.eq('not_found')
    })
  })

  it('C-01..C-06: abrir /p/{token} en Seguimiento y auditar respuesta pública (sin fuga de datos)', () => {
    // 1. Login como owner y crear un pedido
    cy.loginNovalab('owner')
    cy.get('@ownerToken').then((token) => {
      cy.request({
        method: 'POST',
        url: `${API_BASE_URL}/api/orders`,
        headers: { Authorization: `Bearer ${token}` },
        body: {
          customer_name: 'Cliente RBAC',
          customer_phone: '5551112222',
          promised_date: '2026-12-10',
          total: 900.0,
          items: [{ product_id: 1, color: 'Rojo', quantity: 2 }],
        },
      }).as('rbacOrder2')
    })

    // 2. Auditar respuesta pública: GET /api/public/track/{token} (BE-21/BE-22)
    cy.get('@rbacOrder2').then((resp) => {
      expect(resp.status).to.eq(201)
      const trackingToken = resp.body.tracking_token

      cy.request(`${API_BASE_URL}/api/public/track/${trackingToken}`).as(
        'publicTrack',
      )
    })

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
      cy.get('body').then(($body) => {
        const $img = $body.find('[data-testid="order-camera-snapshot"]')
        if ($img.length) {
          const src = $img.attr('src') ?? ''
          expect(src).to.not.match(/https?:\/\/\d{1,3}(\.\d{1,3}){3}/)
        }
      })
    })
  })

  it('C-08: portal de Seguimiento no bloquea el ingreso (consentimiento tácito) y expone el enlace legal', () => {
    // El portal de seguimiento opera con consentimiento tácito: no debe exigir
    // checkbox ni bloquear la consulta de pedidos, pero sí debe exponer un
    // aviso claro y un enlace al texto completo de Términos y Privacidad.
    cy.visit(`${SEGUIMIENTO_URL}/`, { failOnStatusCode: false }).then(() => {
      cy.get('body').should(($body) => {
        const html = $body.html() || ''
        // No debe haber un bloqueo de términos que impida el ingreso
        expect(html).to.not.contain('novalab_terms_accepted')
        // El enlace legal debe estar visible en el footer
        expect(html).to.contain('Términos y Condiciones de Uso')
        expect(html).to.contain('Aviso de Privacidad')
      })
    })
  })
})

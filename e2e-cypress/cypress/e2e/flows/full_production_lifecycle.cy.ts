/// <reference types="cypress" />

import {
  PUBLIC_TRACK_ALLOWED_KEYS,
  PUBLIC_TRACK_FORBIDDEN_KEYS,
  PRINT_JOB_ALLOWED_KEYS,
} from '../../support/novalab-contract'

const API_BASE_URL =
  Cypress.env('API_BASE_URL') || 'http://localhost:8084'
const SEGUIMIENTO_URL =
  Cypress.env('SEGUIMIENTO_URL') || 'http://localhost:4000'
const FINANZAS_URL = Cypress.env('FINANZAS_URL') || 'http://localhost:5000'

context('NOVALAB — Flujo operativo cruzado (full_production_lifecycle)', () => {
  it('P-03/P-05/P-06/P-08/P-10/P-14: impresora dedicada, cama libre, falla, reimpresión, envío y seguimiento', () => {
    const now = new Date()
    const month = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`

    // ------------------------------------------------------------------
    // Token de owner (alias ownerToken) y variable de cierre para peticiones
    // ------------------------------------------------------------------
    let token = ''
    cy.loginNovalab('owner')
    cy.get('@ownerToken').then((t) => {
      token = t
    })

    // ------------------------------------------------------------------
    // Impresora dedicada para la prueba: asegurar que haya una idle.
    // Si no la hay, se crea una (queda en estado "idle" tras el alta).
    // ------------------------------------------------------------------
    cy.get('@ownerToken').then((t) => {
      token = t
      cy.request({
        method: 'POST',
        url: `${API_BASE_URL}/api/printers`,
        headers: { Authorization: `Bearer ${t}` },
        body: {
          name: 'Prusa E2E Test',
          model: 'Prusa MK4',
          octoprint_url: 'http://127.0.0.1:9999',
          api_key: 'test-key',
        },
      }).as('e2ePrinter')
    })

    cy.get('@e2ePrinter').then((r) => {
      expect(r.status).to.eq(201)
      const printerId = r.body.id
      expect(r.body.state).to.eq('idle')
      cy.wrap(printerId).as('printerId')
    })

    // ------------------------------------------------------------------
    // Pedido semilla en Producción y su primer ítem
    // ------------------------------------------------------------------
    cy.get('@ownerToken').then((t) => {
      token = t
      cy.request({
        method: 'POST',
        url: `${API_BASE_URL}/api/orders`,
        headers: { Authorization: `Bearer ${t}` },
        body: {
          customer_name: 'Cliente Ciclo Vida',
          customer_phone: '5559876543',
          promised_date: '2026-12-20',
          total: 1200.0,
          items: [{ product_id: 1, color: 'Blanco', quantity: 3 }],
        },
      }).as('createOrder')
    })

    cy.get('@createOrder').then((orderResp) => {
      expect(orderResp.status).to.eq(201)
      const itemId = orderResp.body.items[0].id
      cy.wrap(itemId).as('itemId')
    })

    // ------------------------------------------------------------------
    // P-03: asignar el ítem a la impresora en la cola (con versión de cola)
    // ------------------------------------------------------------------
    cy.get('@ownerToken').then((t) => {
      token = t
      cy.request({
        method: 'GET',
        url: `${API_BASE_URL}/api/queue`,
        headers: { Authorization: `Bearer ${t}` },
      }).as('queue')
    })

    cy.get('@queue').then((qResp) => {
      expect(qResp.status).to.eq(200)
      const version = qResp.body.version
      cy.get('@ownerToken').then((t) => {
        token = t
        cy.get('@itemId').then((itemId) => {
          cy.get('@printerId').then((printerId) => {
            cy.request({
              method: 'POST',
              url: `${API_BASE_URL}/api/queue/accept`,
              headers: { Authorization: `Bearer ${t}` },
              body: {
                version,
                assignments: [{ item_id: itemId, printer_id: printerId }],
              },
              failOnStatusCode: false,
            }).as('queueAccept')
          })
        })
      })
    })

    cy.get('@queueAccept').then((acceptResp) => {
      expect(acceptResp.status).to.be.oneOf([200, 201])
    })

    // ------------------------------------------------------------------
    // BE-05 / P-05: confirmación de "cama libre" e iniciar impresión
    // ------------------------------------------------------------------
    cy.get('@ownerToken').then((t) => {
      token = t
      cy.get('@itemId').then((itemId) => {
        cy.get('@printerId').then((printerId) => {
          cy.request({
            method: 'POST',
            url: `${API_BASE_URL}/api/print-jobs`,
            headers: { Authorization: `Bearer ${t}` },
            body: { item_id: itemId, printer_id: printerId },
          }).as('printJob')
        })
      })
    })

    cy.get('@printJob').then((jobResp) => {
      expect(jobResp.status).to.eq(201)
      expect(jobResp.body).to.not.be.undefined
      expect(jobResp.body.state).to.eq('printing')
      const jobId = jobResp.body.id
      cy.wrap(jobId).as('jobId')

      // ------------------------------------------------------------------
      // P-06: registrar una falla en el job
      // ------------------------------------------------------------------
      cy.get('@ownerToken').then((t) => {
        token = t
        cy.request({
          method: 'POST',
          url: `${API_BASE_URL}/api/print-jobs/${jobId}/fail`,
          headers: { Authorization: `Bearer ${t}` },
          body: { reason: 'Desplazamiento de capas por vibración' },
        }).as('failJob')
      })
    })

    cy.get('@failJob').then((failResp) => {
      expect(failResp.status).to.eq(200)
      expect(failResp.body.state).to.eq('failed')
      expect(failResp.body.failure_reason).to.eq(
        'Desplazamiento de capas por vibración',
      )

      // ------------------------------------------------------------------
      // F-08: el costo de falla aparece en Finanzas
      // ------------------------------------------------------------------
      cy.get('@ownerToken').then((t) => {
        token = t
        cy.request({
          method: 'GET',
          url: `${API_BASE_URL}/api/finance/failures?month=${month}`,
          headers: { Authorization: `Bearer ${t}` },
        }).as('failures')
      })
    })

    cy.get('@failures').then((failuresResp) => {
      expect(failuresResp.status).to.eq(200)
      const failures = failuresResp.body
      expect(failures).to.have.length.greaterThan(0)
      const ourMonth = failures.find((f: any) => f.month === month)
      expect(ourMonth).to.exist
      expect(ourMonth.failed_jobs_count).to.be.greaterThan(0)
      expect(ourMonth.money_lost).to.be.greaterThan(0)

      // ------------------------------------------------------------------
      // P-10: reimpresión (crea un job nuevo en "queued")
      // ------------------------------------------------------------------
      cy.get('@ownerToken').then((t) => {
        token = t
        cy.get('@jobId').then((jobId) => {
          cy.request({
            method: 'POST',
            url: `${API_BASE_URL}/api/print-jobs/${jobId}/reprint`,
            headers: { Authorization: `Bearer ${t}` },
          }).as('reprint')
        })
      })
    })

    cy.get('@reprint').then((reprintResp) => {
      expect(reprintResp.status).to.eq(201)
      expect(reprintResp.body.state).to.eq('queued')
      const newJobId = reprintResp.body.id
      cy.wrap(newJobId).as('newJobId')

      // Iniciar el job de reimpresión (impresora volvió a idle tras el fallo)
      cy.get('@ownerToken').then((t) => {
        token = t
        cy.get('@itemId').then((itemId) => {
          cy.get('@printerId').then((printerId) => {
            cy.request({
              method: 'POST',
              url: `${API_BASE_URL}/api/print-jobs`,
              headers: { Authorization: `Bearer ${t}` },
              body: { item_id: itemId, printer_id: printerId },
            }).as('printJob2')
          })
        })
      })
    })

    cy.get('@printJob2').then((jobResp2) => {
      expect(jobResp2.status).to.eq(201)
      expect(jobResp2.body.state).to.eq('printing')
      const jobId2 = jobResp2.body.id
      cy.wrap(jobId2).as('jobId2')

      // Completar el job de reimpresión
      cy.get('@ownerToken').then((t) => {
        token = t
        cy.request({
          method: 'POST',
          url: `${API_BASE_URL}/api/print-jobs/${jobId2}/complete`,
          headers: { Authorization: `Bearer ${t}` },
        }).as('completeJob')
      })
    })

    cy.get('@completeJob').then((completeResp) => {
      expect(completeResp.status).to.eq(200)
      expect(completeResp.body.state).to.eq('printed')

      // ------------------------------------------------------------------
      // P-14: registrar el envío con guía (shipped → delivered)
      // ------------------------------------------------------------------
      cy.get('@createOrder').then((orderResp) => {
        const orderId = orderResp.body.id
        cy.get('@ownerToken').then((t) => {
          token = t
          cy.request({
            method: 'PATCH',
            url: `${API_BASE_URL}/api/orders/${orderId}/status`,
            headers: { Authorization: `Bearer ${t}` },
            body: { status: 'shipped' },
          }).as('shipped')
        })
      })
    })

    cy.get('@shipped').then((shippedResp) => {
      expect(shippedResp.status).to.eq(200)
      expect(shippedResp.body.status).to.eq('shipped')
      cy.get('@createOrder').then((orderResp) => {
        const orderId = orderResp.body.id
        cy.get('@ownerToken').then((t) => {
          token = t
          cy.request({
            method: 'PATCH',
            url: `${API_BASE_URL}/api/orders/${orderId}/status`,
            headers: { Authorization: `Bearer ${t}` },
            body: { status: 'delivered' },
          }).as('delivered')
        })
      })
    })

    cy.get('@delivered').then((deliveredResp) => {
      expect(deliveredResp.status).to.eq(200)
      expect(deliveredResp.body.status).to.eq('delivered')

      // ------------------------------------------------------------------
      // C-02 / C-05: rastreo público y línea de tiempo actualizados
      // ------------------------------------------------------------------
      cy.get('@createOrder').then((orderResp) => {
        const trackingToken = orderResp.body.tracking_token
        cy.request(
          `${API_BASE_URL}/api/public/track/${trackingToken}`,
        ).as('publicTrack')
      })
    })

    cy.get('@publicTrack').then((publicResp) => {
      expect(publicResp.status).to.eq(200)
      cy.assertExactContract(
        publicResp.body,
        PUBLIC_TRACK_ALLOWED_KEYS,
        PUBLIC_TRACK_FORBIDDEN_KEYS,
      )
      expect(publicResp.body.status).to.eq('delivered')
      const statuses = publicResp.body.history.map((h: any) => h.status)
      expect(statuses).to.include('delivered')
    })
  })
})

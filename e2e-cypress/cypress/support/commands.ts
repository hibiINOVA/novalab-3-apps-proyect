/// <reference types="cypress" />

declare global {
  namespace Cypress {
    interface Chainable {
      /**
       * Inicia sesión programática vía API y devuelve el JWT.
       * @param role 'owner' | 'operator'
       */
      loginNovalab(role: 'owner' | 'operator'): Chainable<string>

      /**
       * Devuelve el token del último login realizado con loginNovalab.
       */
      getAccessToken(): Chainable<string | null>

      /**
       * Valida cardinalidad estricta de llaves de un objeto contra
       * llaves permitidas y prohibidas (ni un campo de más, ni uno de menos).
       * @param obj Objeto a validar
       * @param allowedKeys Llaves permitidas (exactas)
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

const API_BASE_URL =
  Cypress.env('API_BASE_URL') || 'http://localhost:8084'

const CREDENTIALS: Record<string, { email: string; password: string }> = {
  owner: { email: 'dueno@novalab.mx', password: 'novalab' },
  operator: { email: 'operador@novalab.mx', password: 'novalab' },
}

// Variable de cierre para almacenar el token del último login
let _accessToken: string | null = null

Cypress.Commands.add('loginNovalab', (role: 'owner' | 'operator') => {
  const creds = CREDENTIALS[role]
  return cy
    .request({
      method: 'POST',
      url: `${API_BASE_URL}/api/auth/login`,
      body: creds,
      failOnStatusCode: false,
    })
    .then((resp) => {
      expect(resp.status).to.eq(200)
      const token = resp.body.access_token
      _accessToken = token
      // Guardar como alias fuera de cualquier callback de cy.session() para
      // que no se limpie al restaurar la sesión (BE-05, P-01). No se retorna
      // el token crudo aquí para no mezclar código async y sync en el callback.
      return cy.wrap(token).as(`${role}Token`)
    })
})

Cypress.Commands.add('getAccessToken', () => {
  return cy.wrap(_accessToken)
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
      const presentForbidden = actualKeys.filter((k) =>
        forbiddenKeys.includes(k),
      )
      expect(presentForbidden).to.be.empty
    }
  },
)

/**
 * Helper de accesibilidad para Flutter Web.
 * Flutter renderiza en <canvas> y expone semántica mediante
 * atributos flt-semantics-* / aria-label cuando el widget las declara.
 * Este comando espera a que un elemento con el texto/semántica dada esté
 * presente y accesible antes de interactuar.
 */
Cypress.Commands.add('fltSemantics', (label: string) => {
  return cy
    .get(`[aria-label="${label}"], [flt-semantics-label="${label}"]`)
    .should('be.visible')
})

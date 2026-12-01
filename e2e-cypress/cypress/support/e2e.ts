import './commands'

// No dejar que errores de JS de las aplicaciones frontends (SPA) fallen el
// test E2E: el contrato real se valida con peticiones API al backend.
Cypress.on('uncaught:exception', () => false)

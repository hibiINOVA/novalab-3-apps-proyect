import { defineConfig } from 'cypress'

export default defineConfig({
  e2e: {
    baseUrl: 'http://localhost:8081',
    setupNodeEvents(on, config) {
      // Variables de entorno soportadas (se pasan con --env o cypress.env.json):
      // API_BASE_URL: backend único (puerto 8081)
      // PRODUCCION_URL: Producción Flutter Web (puerto 3000)
      // SEGUIMIENTO_URL: Seguimiento del cliente (puerto 4000)
      // FINANZAS_URL: Finanzas React (puerto 5000)
      config.env.API_BASE_URL = config.env.API_BASE_URL || 'http://localhost:8084'
      config.env.PRODUCCION_URL =
        config.env.PRODUCCION_URL || 'http://localhost:3000'
      config.env.SEGUIMIENTO_URL =
        config.env.SEGUIMIENTO_URL || 'http://localhost:4000'
      config.env.FINANZAS_URL = config.env.FINANZAS_URL || 'http://localhost:5000'
      return config
    },
    // Esperas razonables para un entorno local con 3 frontends + backend
    defaultCommandTimeout: 10000,
    requestTimeout: 10000,
    responseTimeout: 10000,
    pageLoadTimeout: 60000,
    // Vídeo y capturas desactivados para CI rápida (activar con --record si se desea)
    video: false,
    screenshotOnRunFailure: false,
    // Soporta múltiples orígenes (cy.origin) entre Producción/Finanzas (8081)
    // y Seguimiento (8080). Las URLs reales se definen por variable de entorno.
    chromeWebSecurity: false,
  },
  component: {},
})

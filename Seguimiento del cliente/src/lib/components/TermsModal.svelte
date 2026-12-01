<script>
  export let open = false;

  const legalText = `NOVALAB — Términos de Uso y Aviso de Privacidad (v1.0.0)

Al ingresar y utilizar este portal de seguimiento de pedidos aceptas nuestros
Términos y Condiciones de Uso y el Aviso de Privacidad.

1. Objeto de la plataforma
Proveer un sistema integral para la gestión de órdenes de manufactura bajo
pedido, trazabilidad en tiempo real para el consumidor final y control
administrativo/financiero del taller o empresa.

2. Aceptación por aplicación
Producción y Finanzas requieren aceptación expresa (opt-in mediante casilla)
antes de iniciar sesión o ingresar al panel operativo.
El portal de Seguimiento del Cliente opera con consentimiento tácito: al
ingresar y consultar un pedido se aceptan los términos, con aviso visible en
el pie de página y enlace al texto completo.

3. Privacidad y protección de datos
Cada taller o empresa que opere su propia instancia es Responsable del
Tratamiento de los datos de sus empleados y clientes finales.
Datos recabados: nombre/alias del cliente, teléfono y historial de órdenes.
Finalidades: gestionar el ciclo de vida de las órdenes, permitir la consulta
pública del estatus (Folio + últimos 4 dígitos del teléfono) y generar
reportes internos de ingresos, egresos y saldos.
NOVALAB no comercializa, alquila ni transfiere bases de datos personales a
terceros con fines publicitarios.
Derechos ARCO: los titulares pueden ejercer acceso, rectificación,
cancelación u oposición ante el taller o empresa responsable.

4. Exención de garantías
Software entregado "TAL CUAL" (AS IS), sin garantías expresas o implícitas.

Licencia dual: código bajo Apache License 2.0 para uso comunitario
(autoalojado) y licencia comercial para entrega a clientes.
Repositorio oficial: github.com/hibiINOVA/novalab-3-apps-proyect
`;
</script>

{#if open}
  <div
    class="fixed inset-0 z-50 flex items-center justify-center"
    role="dialog"
    aria-modal="true"
    on:click|stopPropagation={() => {}}
  >
    <div
      class="fixed inset-0 bg-black/60 backdrop-blur-sm"
      on:click={() => (open = false)}
    ></div>
    <div class="panel-highlight w-full max-w-2xl p-0 max-h-[85vh] flex flex-col">
      <div class="border-b border-[#1E293B] px-5 py-4 flex justify-between items-start">
        <h2 class="tech-title text-sm">
          Términos y Condiciones de Uso y Aviso de Privacidad
        </h2>
        <button
          on:click={() => (open = false)}
          class="text-[#00FF87] hover:text-[#05080F] hover:bg-[#00FF87]/20 px-2 py-1 border border-[#00FF87]/40"
        >
          Cerrar
        </button>
      </div>
      <div class="overflow-y-auto p-5 font-mono text-xs text-[#CBD5E1] leading-relaxed whitespace-pre-wrap max-h-[60vh]">
        {legalText}
      </div>
    </div>
  </div>
{/if}

<style>
  .tech-title {
    font-family: 'Space Grotesk', Rajdhani, system-ui, sans-serif;
    font-weight: 700;
    letter-spacing: 0.04em;
    text-transform: uppercase;
    color: var(--text-primary, #f1f5f9);
  }
  .panel-highlight {
    background: var(--bg-surface, #0b1120);
    border: 1px solid var(--border-glow, #00ff87);
    border-radius: 3px;
    box-shadow: 0 0 14px rgba(0, 255, 135, 0.08);
  }
  pre {
    font-family: 'JetBrains Mono', ui-monospace, monospace;
  }
</style>

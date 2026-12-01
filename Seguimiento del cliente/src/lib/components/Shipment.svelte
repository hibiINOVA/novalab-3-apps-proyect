<svelte:options runes />

<script>
  let { shipment } = $props();
</script>

{#if shipment}
  <section class="shipment" aria-label="Envío" data-testid="order-field-shipment">
    <h2 class="shipment-title">Envío</h2>
    <ul class="shipment-list">
      <li>
        <span class="label">Paquetería</span>
        <span class="value" data-field-key="carrier">{shipment.carrier}</span>
      </li>
      {#if shipment.tracking_number}
        <li>
          <span class="label">Número de guía</span>
          <span class="value" data-field-key="tracking_number">
            {shipment.tracking_number}
          </span>
        </li>
        {#if shipment.tracking_url}
          <li>
            <a
              href={shipment.tracking_url}
              target="_blank"
              rel="noopener"
              class="track-btn"
              data-field-key="tracking_url"
            >Rastrear en Estafeta</a
            >
          </li>
        {/if}
      {/if}
      {#if shipment.shipped_at}
        <li>
          <span class="label">Enviado</span>
          <span class="value" data-field-key="shipped_at"
            >{new Date(shipment.shipped_at).toLocaleDateString('es-MX', {
              day: 'numeric',
              month: 'short',
              year: 'numeric',
            })}</span
          >
        </li>
      {/if}
      {#if shipment.delivered_at}
        <li>
          <span class="label">Entregado</span>
          <span class="value" data-field-key="delivered_at"
            >{new Date(shipment.delivered_at).toLocaleDateString('es-MX', {
              day: 'numeric',
              month: 'short',
              year: 'numeric',
            })}</span
          >
        </li>
      {/if}
    </ul>
  </section>
{/if}

<style>
  .shipment {
    margin-top: 1rem;
    border: 1px solid var(--border-dim, #1e293b);
    border-radius: 3px;
    background: var(--bg-surface, #0b1120);
  }
  .shipment-title {
    font-size: 0.7rem;
    font-weight: 700;
    letter-spacing: 0.14em;
    text-transform: uppercase;
    color: var(--text-muted, #64748b);
    margin: 0;
    padding: 0.75rem;
    border-bottom: 1px solid var(--border-dim, #1e293b);
    background: #0a0e1c;
    font-family: 'JetBrains Mono', ui-monospace, monospace;
  }
  .shipment-list {
    list-style: none;
    margin: 0;
    padding: 0;
  }
  .shipment-list li {
    display: flex;
    justify-content: space-between;
    padding: 0.65rem 0.75rem;
    border-bottom: 1px solid var(--border-dim, #1e293b);
    font-size: 0.85rem;
  }
  .shipment-list li:last-child {
    border-bottom: none;
  }
  .label {
    color: var(--text-muted, #64748b);
    font-family: 'JetBrains Mono', ui-monospace, monospace;
  }
  .value {
    font-weight: 700;
    color: var(--text-primary, #f1f5f9);
    font-family: 'JetBrains Mono', ui-monospace, monospace;
  }
  .track-btn {
    margin-top: 0.5rem;
    display: inline-block;
    background: transparent;
    color: var(--neon-cyan, #00e5ff);
    text-decoration: underline;
    text-decoration-color: rgba(0, 229, 255, 0.35);
    font-size: 0.8rem;
    font-weight: 700;
    padding: 0.5rem 0.9rem;
    border: 1px solid var(--neon-cyan, #00e5ff);
    border-radius: 3px;
    cursor: pointer;
    font-family: 'Space Grotesk', Rajdhani, system-ui, sans-serif;
    text-transform: uppercase;
    letter-spacing: 0.04em;
  }
  .track-btn:hover {
    background: var(--neon-cyan, #00e5ff);
    color: #05080f;
    text-decoration-color: var(--neon-cyan, #00e5ff);
  }
</style>

<svelte:options runes />

<script>
  let { order, status = order?.status } = $props();

  import { labelFor, ORDER_TIMELINE } from '$lib/types';

  const steps = $derived(
    status === 'cancelled' ? ['confirmed', 'cancelled'] : ORDER_TIMELINE,
  );

  const currentIndex = $derived(steps.indexOf(status));
</script>

<section class="timeline" data-testid="order-field-history">
  <h2 class="timeline-title">Estado del pedido</h2>
  <ol class="timeline-list">
    {#each steps as step, i}
      <li
        class="step"
        data-state={i < currentIndex
          ? 'done'
          : i === currentIndex
            ? 'current'
            : 'upcoming'}
        data-field-key={`history-${step}`}
      >
        <span class="badge">{i + 1}</span>
        <div class="content">
          <span class="text">{labelFor(step)}</span>
          {#each order?.history as h}
            {#if h.status === step}
              <span class="at"
                >{new Date(h.occurred_at).toLocaleString('es-MX', {
                  day: 'numeric',
                  month: 'short',
                  hour: '2-digit',
                  minute: '2-digit',
                })}</span
              >
            {/if}
          {/each}
        </div>
        {#if i < steps.length - 1}
          <span
            class="connector"
            class:hidden={i >= currentIndex && i !== currentIndex - 1}
          ></span>
        {/if}
      </li>
    {/each}
  </ol>
</section>

<style>
  .timeline {
    margin-top: 1rem;
  }
  .timeline-title {
    font-size: 0.7rem;
    font-weight: 700;
    letter-spacing: 0.14em;
    text-transform: uppercase;
    color: var(--text-muted, #64748b);
    margin-bottom: 0.75rem;
    font-family: 'JetBrains Mono', ui-monospace, monospace;
  }
  .timeline-list {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
    position: relative;
    padding-left: 26px;
    border-left: 1px solid var(--border-dim, #1e293b);
  }
  .step {
    display: flex;
    align-items: center;
    gap: 0.75rem;
    position: relative;
  }
  .badge {
    width: 20px;
    height: 20px;
    border-radius: 3px;
    display: grid;
    place-items: center;
    font-size: 0.7rem;
    font-weight: 800;
    flex-shrink: 0;
    background: #0a0e1c;
    color: var(--text-muted, #9ca3af);
    border: 1px solid var(--border-dim, #1e293b);
    font-family: 'JetBrains Mono', ui-monospace, monospace;
  }
  .content {
    flex: 1;
    min-width: 0;
  }
  .text {
    font-size: 0.85rem;
    font-weight: 600;
    color: var(--text-primary, #f1f5f9);
    font-family: 'Inter', system-ui, sans-serif;
  }
  .at {
    font-size: 0.7rem;
    color: var(--text-muted, #64748b);
    margin-left: 0.5rem;
    white-space: nowrap;
    font-family: 'JetBrains Mono', ui-monospace, monospace;
  }
  .connector {
    width: 1px;
    height: 20px;
    background: var(--border-dim, #1e293b);
    margin-left: 9.5px;
    flex-shrink: 0;
    position: absolute;
    left: 9.5px;
    top: 22px;
  }
  .connector.hidden {
    display: none;
  }

  .step[data-state='done'] .badge {
    background: var(--neon-mint, #00ff87);
    color: #05080f;
    border-color: var(--neon-mint, #00ff87);
    box-shadow: 0 0 10px rgba(0, 255, 135, 0.5);
  }
  .step[data-state='done'] .text {
    color: var(--text-muted, #64748b);
  }
  .step[data-state='current'] .badge {
    background: var(--neon-mint, #00ff87);
    color: #05080f;
    border-color: var(--neon-mint, #00ff87);
    animation: pulse 2s infinite;
    box-shadow: 0 0 14px rgba(0, 255, 135, 0.6);
  }
  .step[data-state='current'] .text {
    color: var(--neon-mint, #00ff87);
  }

  @keyframes pulse {
    0%, 100% { opacity: 1; transform: scale(1); }
    50% { opacity: .7; transform: scale(1.15); }
  }
</style>

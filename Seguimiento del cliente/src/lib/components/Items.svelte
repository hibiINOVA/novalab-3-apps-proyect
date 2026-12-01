<svelte:options runes />

<script>
  let { items } = $props();

  const pct = (item) =>
    Math.min(100, Math.max(0, (item.printed_quantity / item.quantity) * 100));
</script>

<section class="items">
  <h2 class="items-title">Piezas del pedido</h2>
  <ul class="items-list">
    {#each items as item}
      <li class="item" data-testid="order-field-item">
        <div class="item-info">
          <div class="item-name" data-field-key="product_name">
            {item.product_name}{#if item.color}
              · {item.color}{/if}
          </div>
          <div class="item-progress-text" data-field-key="progress">
            {item.printed_quantity} de {item.quantity} impresas
          </div>
        </div>
        <div class="item-progress">
          <div class="item-bar" style:width={pct(item) + '%'}></div>
        </div>
        <span class="item-state" data-state={item.state} data-field-key="state">
          {item.state}
        </span>
      </li>
    {/each}
  </ul>
</section>

<style>
  .items {
    margin-top: 1rem;
  }
  .items-title {
    font-size: 0.7rem;
    font-weight: 700;
    letter-spacing: 0.14em;
    text-transform: uppercase;
    color: var(--text-muted, #64748b);
    margin-bottom: 0.6rem;
    font-family: 'JetBrains Mono', ui-monospace, monospace;
  }
  .items-list {
    display: flex;
    flex-direction: column;
    gap: 0.6rem;
  }
  .item {
    display: flex;
    flex-direction: column;
    gap: 0.4rem;
  }
  .item-info {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    gap: 0.5rem;
  }
  .item-name {
    font-size: 0.85rem;
    font-weight: 700;
    color: var(--text-primary, #f1f5f9);
    min-width: 0;
    font-family: 'Inter', system-ui, sans-serif;
  }
  .item-progress-text {
    font-size: 0.7rem;
    color: var(--text-muted, #64748b);
    white-space: nowrap;
    font-family: 'JetBrains Mono', ui-monospace, monospace;
  }
  .item-progress {
    width: 100%;
    height: 6px;
    background: #0a0e1c;
    border: 1px solid var(--border-dim, #1e293b);
    border-radius: 3px;
    overflow: hidden;
  }
  .item-bar {
    height: 100%;
    background: var(--neon-mint, #00ff87);
    border-radius: 3px;
    transition: width 0.3s ease;
  }
  .item-state {
    display: inline-block;
    font-size: 0.65rem;
    font-weight: 800;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    padding: 0.12rem 0.5rem;
    border: 1px solid;
    border-radius: 3px;
    color: #ffffff;
    width: fit-content;
    font-family: 'JetBrains Mono', ui-monospace, monospace;
  }
  .item-state[data-state='printing'] {
    background: var(--neon-mint, #00ff87);
    color: #05080f;
    border-color: var(--neon-mint, #00ff87);
  }
  .item-state[data-state='queued'] {
    background: transparent;
    color: var(--neon-cyan, #00e5ff);
    border-color: var(--neon-cyan, #00e5ff);
  }
  .item-state[data-state='printed'] {
    background: var(--neon-mint, #00ff87);
    color: #05080f;
    border-color: var(--neon-mint, #00ff87);
  }
  .item-state[data-state='pending'] {
    background: transparent;
    color: var(--text-muted, #9ca3af);
    border-color: var(--border-dim, #1e293b);
    color: var(--text-muted, #9ca3af);
  }
  .item-state[data-state='failed'] {
    background: transparent;
    color: var(--neon-crimson, #ff2a5f);
    border-color: var(--neon-crimson, #ff2a5f);
  }
</style>

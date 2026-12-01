<svelte:options runes />

<script>
  import { onMount, onDestroy } from 'svelte';

  let { token, printing = false } = $props();

  let src = $state(null);
  let updatedAgo = $state(null);
  let err = $state(null);
  let timer = null;
  let lastFetch = 0;

  async function fetchSnapshot() {
    if (!token) return;
    try {
      const res = await fetch(
        `/api/public/track/${encodeURIComponent(token)}/camera`,
      );
      if (res.status === 204) {
        src = null;
        err = null;
        return;
      }
      if (!res.ok) {
        src = null;
        err = 'no_disponible';
        return;
      }
      const blob = await res.blob();
      src = URL.createObjectURL(blob);
      lastFetch = Date.now();
      err = null;
      updatedAgo = 'hace unos momentos';
    } catch {
      err = 'error';
    }
  }

  function tick() {
    if (!lastFetch) return;
    const s = Math.floor((Date.now() - lastFetch) / 1000);
    updatedAgo =
      s < 60
        ? `actualizado hace ${s}s`
        : `actualizado hace ${Math.floor(s / 60)}m`;
  }

  onMount(() => {
    fetchSnapshot();
    timer = setInterval(
      () => {
        fetchSnapshot();
        tick();
      },
      printing ? 12000 : 1000,
    );
  });

  onDestroy(() => {
    if (timer) clearInterval(timer);
    if (src) URL.revokeObjectURL(src);
  });

  $effect(() => {
    if (printing) {
      clearInterval(timer);
      timer = setInterval(() => {
        fetchSnapshot();
        tick();
      }, 12000);
    } else {
      clearInterval(timer);
      timer = setInterval(tick, 1000);
    }
  });
</script>

<section class="camera" aria-label="Vista de impresión">
  <div class="camera-head">
    <h2 class="camera-title">Vista de impresión</h2>
    <span class="tech-chip">{printing ? 'KLIPPER ONLINE' : 'SIGNAL IDLE'}</span>
  </div>
  {#if err === 'no_disponible'}
    <p class="camera-empty">
      No hay imagen de cámara disponible en este momento.
    </p>
  {:else if err === 'error'}
    <p class="camera-empty">No se pudo cargar la imagen de la cámara.</p>
  {:else if src}
    <figure class="camera-figure">
      <img {src} alt="Impresión en curso" class="camera-img" data-testid="order-camera-snapshot" />
      <figcaption class="camera-caption">{updatedAgo}</figcaption>
    </figure>
  {:else}
    <p class="camera-empty">
      La cámara se mostrará aquí mientras se imprime tu pedido.
    </p>
  {/if}
</section>

<style>
  .camera {
    margin-top: 1rem;
    border: 1px solid var(--border-dim, #1e293b);
    border-radius: 3px;
    background: var(--bg-surface, #0b1120);
  }
  .camera-head {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 0.75rem;
    border-bottom: 1px solid var(--border-dim, #1e293b);
    background: #0a0e1c;
  }
  .camera-title {
    font-size: 0.7rem;
    font-weight: 700;
    letter-spacing: 0.14em;
    text-transform: uppercase;
    color: var(--text-muted, #64748b);
    margin: 0;
    font-family: 'JetBrains Mono', ui-monospace, monospace;
  }
  .tech-chip {
    font-family: 'JetBrains Mono', ui-monospace, monospace;
    font-size: 0.65rem;
    font-weight: 700;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    border: 1px solid;
    border-radius: 3px;
    padding: 0.15rem 0.5rem;
  }
  .tech-chip { color: var(--text-muted, #64748b); border-color: var(--border-dim, #1e293b); }
  .camera-figure {
    margin: 0;
    padding: 0.75rem;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.5rem;
  }
  .camera-img {
    width: 100%;
    max-width: 320px;
    height: auto;
    border: 1px solid var(--border-dim, #1e293b);
    border-radius: 3px;
    background: #05080f;
    display: block;
  }
  .camera-caption {
    font-size: 0.7rem;
    color: var(--text-muted, #64748b);
    font-family: 'JetBrains Mono', ui-monospace, monospace;
  }
  .camera-empty {
    padding: 1.5rem 1rem;
    text-align: center;
    font-size: 0.8rem;
    color: var(--text-muted, #64748b);
    margin: 0;
    font-family: 'Inter', system-ui, sans-serif;
  }
</style>

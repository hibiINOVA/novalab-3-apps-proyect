<script lang="ts">
  import type { LayoutData } from './$types';
  import Footer from '$lib/components/Footer.svelte';

  export let data: LayoutData;
</script>

<svelte:head>
  <title>{data.title ?? 'Seguimiento de pedido — NOVALAB'}</title>
</svelte:head>

<div class="app">
  <main>
    <slot />
  </main>
  <Footer />
</div>

<style>
  :global(html) {
    font-family:
      'Space Grotesk',
      Rajdhani,
      system-ui,
      -apple-system,
      Segoe UI,
      Roboto,
      Helvetica Neue,
      Arial,
      sans-serif;
    line-height: 1.5;
    -webkit-tap-highlight-color: transparent;
  }
  :global(body) {
    margin: 0;
    color: var(--nv-text, #f1f5f9);
    background: var(--bg-void, #05080f);
    font-feature-settings: "tnum" 1;
    font-variant-numeric: tabular-nums;
  }
  .app {
    min-height: 100dvh;
    display: flex;
    flex-direction: column;
  }
  main {
    flex: 1;
    padding: env(safe-area-inset-top, 0) 1rem env(safe-area-inset-bottom, 0)
      1rem;
  }
</style>

<style global>
  @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@400;700&family=Space+Grotesk:wght@600;700&display=swap');
</style>

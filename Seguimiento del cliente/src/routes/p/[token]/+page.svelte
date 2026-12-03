<svelte:options runes />

<script>
  import { onMount, onDestroy } from 'svelte';
  let { data } = $props();
  import { page } from '$app/stores';
  import { publicApi, ApiError } from '$lib/api';
  import { order, branding, error, loading } from '$lib/stores';
  import { labelFor, DUE_STATE_LABELS } from '$lib/types';
  import Header from '$lib/components/Header.svelte';
  import Timeline from '$lib/components/Timeline.svelte';
  import Items from '$lib/components/Items.svelte';
  import Camera from '$lib/components/Camera.svelte';
  import Shipment from '$lib/components/Shipment.svelte';

  const token = $derived(data?.token ?? $page.params.token);

  let brand = $derived($branding);
  let ord = $derived($order);
  let err = $derived($error);
  let loadingState = $derived($loading);
  let pollingTimer = null;

  const primary = $derived(brand?.primary_color ?? '#0B1120');
  const accent = $derived(brand?.accent_color ?? '#00FF87');

  function applyTheme() {
    const root = document.documentElement;
    root.style.setProperty('--nv-primary', primary);
    root.style.setProperty('--nv-accent', accent);
    // Nunca se usa background_color (podría ser #FFFFFF) como fondo de tema:
    // rompe el contraste sobre la estética oscura Cyberpunk Industrial HUD.
    root.style.setProperty('--bg-void', '#05080F');
    root.style.setProperty('--bg-surface', '#0B1120');
    root.style.setProperty('--border-dim', '#1E293B');
    root.style.setProperty('--border-glow', accent);
    root.style.setProperty('--neon-mint', accent);
    root.style.setProperty('--neon-cyan', '#00E5FF');
    root.style.setProperty('--neon-crimson', '#FF2A5F');
    root.style.setProperty('--text-primary', '#F1F5F9');
    root.style.setProperty('--text-muted', '#64748B');
  }

  $effect(() => applyTheme());

  async function loadOrder() {
    loading.set(true);
    error.set(null);
    try {
      const o = await publicApi.getTrack(token);
      order.set(o);
    } catch (e) {
      if (e instanceof ApiError) {
        error.set(
          e.status === 404
            ? 'No encontramos ese pedido. Verifica que el enlace sea correcto.'
            : 'No se pudo cargar el pedido. Inténtalo de nuevo.',
        );
      } else {
        error.set('No se pudo cargar el pedido. Inténtalo de nuevo.');
      }
    } finally {
      loading.set(false);
    }
  }

  function startPolling() {
    if (pollingTimer) clearInterval(pollingTimer);
    pollingTimer = setInterval(() => {
      if (document.visibilityState === 'visible') loadOrder();
    }, 15000);
  }

  function stopPolling() {
    if (pollingTimer) clearInterval(pollingTimer);
  }

  onMount(() => {
    applyTheme();
    loadOrder();
    startPolling();
  });

  onDestroy(() => stopPolling());

  $effect(() => {
    const onVisible = () => {
      if (document.visibilityState === 'visible') startPolling();
      else stopPolling();
    };
    document.addEventListener('visibilitychange', onVisible);
    onVisible();
    return () => document.removeEventListener('visibilitychange', onVisible);
  });

  const status = $derived(ord?.status);
  const printing = $derived(status === 'printing' || status === 'queued');
  const promised = $derived(ord?.promised_date);
  const estLabel = $derived(
    promised
      ? new Date(promised).toLocaleDateString('es-MX', {
          weekday: 'long',
          day: 'numeric',
          month: 'long',
          year: 'numeric',
        })
      : null,
  );
</script>

<Header />

{#if loadingState}
  <section class="page">
    <p class="loading">Cargando tu pedido…</p>
  </section>
{:else if err}
  <section class="page">
    <div class="empty">
      <p class="empty-title">¡Ups!</p>
      <p class="empty-msg">{err}</p>
    </div>
  </section>
{:else if ord}
  <section class="page" data-testid="order-field-root">
    <div class="badge-row">
      <span
        class="status-badge"
        data-field-key="status"
        style:background-color={printing
          ? 'var(--border-glow, #00FF87)'
          : 'var(--neon-cyan, #00E5FF)'}
        style:color={printing ? '#05080F' : '#05080F'}
      >
        {labelFor(status)}
      </span>
      {#if estLabel}
        <span class="est-badge" data-field-key="promised_date">
          Entrega estimada: {estLabel}
        </span>
      {/if}
    </div>
    <Timeline order={ord} {status} />
    <Items items={ord.items} />
    <Camera {token} {printing} />
    <Shipment shipment={ord.shipment} />
  </section>
{:else}
  <section class="page">
    <div class="empty">
      <p class="empty-title">Pedido no disponible</p>
      <p class="empty-msg">No se pudo obtener la información del pedido.</p>
    </div>
  </section>
{/if}

<style>
  :global(body) {
    transition: background-color 0.3s ease, color 0.3s ease;
  }
  .page {
    max-width: 480px;
    margin: 0 auto;
    padding-top: 1rem;
  }
  .loading {
    text-align: center;
    padding: 2rem 1rem;
    color: var(--text-muted, #64748b);
    font-size: 0.85rem;
    font-family: 'JetBrains Mono', ui-monospace, monospace;
  }
  .badge-row {
    display: flex;
    gap: 0.6rem;
    flex-wrap: wrap;
    margin-bottom: 1rem;
  }
  .status-badge {
    display: inline-block;
    font-size: 0.7rem;
    font-weight: 800;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    padding: 0.35rem 0.8rem;
    border-radius: 3px;
    border: 1px solid;
    font-family: 'JetBrains Mono', ui-monospace, monospace;
  }
  .est-badge {
    display: inline-block;
    font-size: 0.7rem;
    font-weight: 600;
    color: var(--text-muted, #64748b);
    padding: 0.35rem 0.8rem;
    border: 1px solid var(--border-dim, #1e293b);
    border-radius: 3px;
    margin-top: 2px;
    font-family: 'JetBrains Mono', ui-monospace, monospace;
  }
  .empty {
    text-align: center;
    padding: 3rem 1rem;
  }
  .empty-title {
    font-size: 1.1rem;
    font-weight: 800;
    letter-spacing: 0.04em;
    text-transform: uppercase;
    color: var(--text-primary, #f1f5f9);
    margin: 0 0 0.5rem;
    font-family: 'Space Grotesk', Rajdhani, system-ui, sans-serif;
  }
  .empty-msg {
    font-size: 0.85rem;
    color: var(--text-muted, #64748b);
    margin: 0;
    font-family: 'Inter', system-ui, sans-serif;
  }
</style>

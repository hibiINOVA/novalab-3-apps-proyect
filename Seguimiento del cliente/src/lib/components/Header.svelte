<svelte:options runes />

<script>
  import { branding } from '$lib/stores';
  import { page } from '$app/stores';
  import { base } from '$app/paths';
  import { goto } from '$app/navigation';

  let brand = $branding;
  const path = $page.url.pathname;

  const primary = brand?.primary_color ?? '#0B1120';
  const accent = brand?.accent_color ?? '#00FF87';
  // Nunca se usa background_color como fondo del navbar: rompe el contraste
  // sobre superficies claras. Se reserva para detalles de marca/acento.
  const name = brand?.business_name ?? 'NOVALAB';

  const isTokenPage = path.startsWith(`${base}/p/`);

  function goBackToLookup() {
    goto(`${base}/`);
  }
</script>

<header class="header">
  <div class="wrap">
    <a class="brand-link" href={base} aria-label="Volver a consulta de folios">
      {#if brand?.logo_url}
        <img class="logo" src={brand.logo_url} alt="" />
      {:else}
        <div class="logo-mark" style:background-color={primary}></div>
      {/if}
      <div class="title" data-testid="branding-field-business_name">{name}</div>
    </a>
    <span class="tech-chip" style:background-color="rgba(0, 255, 135, 0.10)" style:color={accent} style:border-color={accent} style:box-shadow={`0 0 10px ${accent}40`}>
      ONLINE
    </span>
    {#if isTokenPage}
      <button class="back-btn" onclick={goBackToLookup} aria-label="Volver a consulta de folios">
        Volver a consulta
      </button>
    {/if}
  </div>
</header>

<style>
  .header {
    position: sticky;
    top: 0;
    z-index: 50;
    padding: 0.85rem 1rem 0.65rem;
    background: #0B132B;
    backdrop-filter: blur(8px);
    -webkit-backdrop-filter: blur(8px);
    border-bottom: 1px solid rgba(0, 255, 135, 0.2);
    box-shadow: 0 0 16px rgba(0, 0, 0, 0.45);
  }
  .wrap {
    display: flex;
    align-items: center;
    gap: 0.75rem;
    width: 100%;
  }
  .brand-link {
    display: flex;
    align-items: center;
    gap: 0.6rem;
    text-decoration: none;
    color: inherit;
    margin-right: auto;
  }
  .logo {
    width: 34px;
    height: 34px;
    border: 1px solid var(--border-dim, #1e293b);
    border-radius: 3px;
    object-fit: cover;
    background: #0a0e1c;
    display: block;
  }
  .logo-mark {
    width: 34px;
    height: 34px;
    border: 1px solid var(--border-dim, #1e293b);
    border-radius: 3px;
    box-shadow: 0 0 12px rgba(0, 255, 135, 0.15);
  }
  .title {
    font-size: 1rem;
    font-weight: 700;
    letter-spacing: 0.04em;
    text-transform: uppercase;
    color: #F8FAFC;
    font-family: 'Space Grotesk', Rajdhani, system-ui, sans-serif;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    max-width: 180px;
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
    white-space: nowrap;
  }
  .back-btn {
    display: inline-flex;
    align-items: center;
    gap: 0.4rem;
    font-family: 'JetBrains Mono', ui-monospace, monospace;
    font-size: 0.65rem;
    font-weight: 700;
    letter-spacing: 0.1em;
    text-transform: uppercase;
    color: #F8FAFC;
    background: rgba(15, 23, 42, 0.6);
    border: 1px solid var(--border-dim, #1e293b);
    border-radius: 3px;
    padding: 0.15rem 0.5rem;
    cursor: pointer;
    backdrop-filter: blur(4px);
    -webkit-backdrop-filter: blur(4px);
  }
  .back-btn:hover {
    border-color: var(--border-glow, #00ff87);
    box-shadow: 0 0 12px rgba(0, 255, 135, 0.12);
  }
  .back-btn:focus-visible {
    outline: 2px solid var(--border-glow, #00ff87);
    outline-offset: 2px;
  }
</style>

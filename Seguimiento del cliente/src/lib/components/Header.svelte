<svelte:options runes />

<script>
  import { branding } from '$lib/stores';

  let brand = $branding;

  const primary = brand?.primary_color ?? '#0B1120';
  const accent = brand?.accent_color ?? '#00FF87';
  const bg = brand?.background_color ?? '#05080F';
  const name = brand?.business_name ?? 'NOVALAB';
</script>

<header class="header" style:background-color={bg} style:border-bottom-color="var(--border-dim, #1e293b)">
  <div class="wrap">
    {#if brand?.logo_url}
      <img class="logo" src={brand.logo_url} alt="" />
    {:else}
      <div class="logo-mark" style:background-color={primary}></div>
    {/if}
    <div class="title" data-testid="branding-field-business_name">{name}</div>
    <span class="tech-chip" style:background-color="rgba(0, 255, 135, 0.12)" style:color={accent} style:border-color={accent}>
      ONLINE
    </span>
  </div>
</header>

<style>
  .header {
    padding: 1rem 1rem 0.75rem;
    border-bottom: 1px solid var(--border-dim, #1e293b);
  }
  .wrap {
    display: flex;
    align-items: center;
    gap: 0.75rem;
  }
  .logo {
    width: 34px;
    height: 34px;
    border: 1px solid var(--border-dim, #1e293b);
    border-radius: 3px;
    object-fit: cover;
    background: #0a0e1c;
  }
  .logo-mark {
    width: 34px;
    height: 34px;
    border: 1px solid var(--border-dim, #1e293b);
    border-radius: 3px;
  }
  .title {
    font-size: 1rem;
    font-weight: 700;
    letter-spacing: 0.04em;
    text-transform: uppercase;
    color: var(--text-primary, #f1f5f9);
    font-family: 'Space Grotesk', Rajdhani, system-ui, sans-serif;
  }
  .tech-chip {
    margin-left: auto;
    font-family: 'JetBrains Mono', ui-monospace, monospace;
    font-size: 0.65rem;
    font-weight: 700;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    border: 1px solid;
    border-radius: 3px;
    padding: 0.15rem 0.5rem;
  }
</style>

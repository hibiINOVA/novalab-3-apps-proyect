<svelte:options runes />

<script>
  import { publicApi } from '$lib/api';
  import { error } from '$lib/stores';
  import { goto } from '$app/navigation';
  import { base } from '$app/paths';

  let folio = $state('');
  let phone = $state('');
  let busy = $state(false);
  let err = $state(null);

  async function handleLookup(e) {
    e.preventDefault();
    err = null;
    const last4 = phone.replace(/\D/g, '').slice(-4);
    if (!folio || last4.length !== 4) {
      err = 'Ingresa el folio y los últimos 4 dígitos de tu teléfono.';
      return;
    }
    busy = true;
    try {
      const { tracking_token } = await publicApi.lookup({
        folio,
        phone_last4: last4,
      });
      goto(`${base}/p/${tracking_token}`);
    } catch (e) {
      if (e.status === 429) {
        err = 'Demasiados intentos. Espera un momento e inténtalo de nuevo.';
      } else if (e.status === 404) {
        err = 'No encontramos un pedido con ese folio y teléfono.';
      } else {
        err = 'No se pudo consultar el pedido. Inténtalo de nuevo.';
      }
    } finally {
      busy = false;
    }
  }
</script>

<main class="page">
  <section class="card">
    <div class="card-head">
      <span class="tech-tag">MOD-02 · RASTREO</span>
      <h1 class="card-title">Buscar tu pedido</h1>
    </div>
    <p class="card-sub">
      Ingresa el folio de tu pedido y los últimos 4 dígitos del teléfono con el
      que se realizó.
    </p>

    {#if err}
      <div class="alert alert-error">{err}</div>
    {/if}

    <form onsubmit={handleLookup} class="form">
      <div class="field">
        <label class="label" for="folio">Folio del pedido</label>
        <input
          id="folio"
          data-testid="lookup-field-folio"
          type="text"
          bind:value={folio}
          placeholder="NL-0001"
          required
          autocomplete="off"
        />
      </div>
      <div class="field">
        <label class="label" for="phone">Últimos 4 dígitos del teléfono</label>
        <input
          id="phone"
          data-testid="lookup-field-phone"
          type="tel"
          bind:value={phone}
          maxlength="4"
          inputmode="numeric"
          required
          autocomplete="off"
          placeholder="1234"
        />
      </div>
      <button type="submit" class="btn btn-primary" disabled={busy}>
        {busy ? 'Buscando…' : 'Buscar pedido'}
      </button>
    </form>
    <p class="hint">
      ¿Tienes un enlace directo? Ábrelo para ver tu pedido sin buscar.
    </p>
  </section>
</main>

<style>
  :global(body) {
    transition: background-color 0.3s ease, color 0.3s ease;
  }
  .page {
    max-width: 460px;
    margin: 0 auto;
    padding-top: 2rem;
  }
  .card {
    border: 1px solid var(--border-dim, #1e293b);
    border-top: 3px solid var(--border-glow, #00ff87);
    border-radius: 3px;
    padding: 1.5rem;
    background: var(--bg-surface, #0b1120);
    box-shadow: 0 0 24px rgba(0, 255, 135, 0.06);
  }
  .card-head {
    display: flex;
    align-items: baseline;
    gap: 10px;
    margin-bottom: 0.5rem;
  }
  .tech-tag {
    font-family: 'JetBrains Mono', ui-monospace, monospace;
    font-size: 0.65rem;
    font-weight: 700;
    letter-spacing: 0.14em;
    text-transform: uppercase;
    color: var(--neon-cyan, #00e5ff);
  }
  .card-title {
    font-size: 1.25rem;
    font-weight: 700;
    letter-spacing: 0.04em;
    text-transform: uppercase;
    color: var(--text-primary, #f1f5f9);
    margin: 0;
  }
  .card-sub {
    font-size: 0.85rem;
    color: var(--text-muted, #64748b);
    margin: 0 0 1.25rem;
    font-family: 'Inter', system-ui, sans-serif;
  }
  .alert {
    padding: 0.75rem 1rem;
    border: 1px solid;
    border-radius: 3px;
    margin-bottom: 1rem;
    font-size: 0.8rem;
    font-family: 'JetBrains Mono', ui-monospace, monospace;
  }
  .alert-error {
    background: rgba(255, 42, 95, 0.08);
    border-color: var(--neon-crimson, #ff2a5f);
    color: var(--neon-crimson, #ff2a5f);
  }
  .form {
    display: flex;
    flex-direction: column;
    gap: 0.9rem;
  }
  .field {
    display: flex;
    flex-direction: column;
    gap: 0.4rem;
  }
  .label {
    font-size: 0.7rem;
    font-weight: 700;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: var(--text-muted, #64748b);
    font-family: 'JetBrains Mono', ui-monospace, monospace;
  }
  input {
    width: 100%;
    padding: 0.7rem 0.85rem;
    border: 1px solid var(--border-dim, #1e293b);
    border-radius: 3px;
    font-size: 1rem;
    background: #0a0e1c;
    color: var(--text-primary, #f1f5f9);
    box-sizing: border-box;
    font-family: 'JetBrains Mono', ui-monospace, monospace;
  }
  input:focus {
    outline: none;
    border-color: var(--border-glow, #00ff87);
    box-shadow: 0 0 0 2px rgba(0, 255, 135, 0.15);
  }
  .btn {
    width: 100%;
    padding: 0.85rem;
    border-radius: 3px;
    border: none;
    font-size: 1rem;
    font-weight: 700;
    cursor: pointer;
    font-family: 'Space Grotesk', Rajdhani, system-ui, sans-serif;
    letter-spacing: 0.04em;
    text-transform: uppercase;
  }
  .btn:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }
  .btn-primary {
    background: var(--bg-surface, #0b1120);
    color: var(--neon-mint, #00ff87);
    border: 1px solid var(--border-glow, #00ff87);
  }
  .btn-primary:not(:disabled):hover {
    background: rgba(0, 255, 135, 0.12);
    box-shadow: 0 0 18px rgba(0, 255, 135, 0.12);
    border-color: var(--border-glow, #00ff87);
  }
  .hint {
    margin-top: 1rem;
    font-size: 0.75rem;
    color: var(--text-muted, #64748b);
    text-align: center;
    font-family: 'JetBrains Mono', ui-monospace, monospace;
  }
</style>

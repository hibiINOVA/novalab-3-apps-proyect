<script>
  import TermsModal from "./TermsModal.svelte";

  let termsOpen = false;
</script>

<footer class="footer">
  <span class="footer-text">
    Seguimiento por <span class="brand">NOVALAB</span>
  </span>
  <p class="footer-legal">
    Al consultar o utilizar este portal aceptas nuestros{" "}
    <span class="legal-link" on:click={() => (termsOpen = true)}>
      Términos y Condiciones de Uso
    </span>{" "}
    y{" "}
    <span class="legal-link" on:click={() => (termsOpen = true)}>
      Aviso de Privacidad
    </span>
    .
  </p>
  <TermsModal {termsOpen} />
</footer>

<style>
  .footer {
    margin-top: auto;
    padding: 1rem 1rem 1.5rem;
    font-size: 0.65rem;
    color: var(--text-muted, #64748b);
    text-align: center;
    letter-spacing: 0.14em;
    text-transform: uppercase;
    border-top: 1px solid var(--border-dim, #1e293b);
    background: var(--bg-surface, #0b1120);
    font-family: 'JetBrains Mono', ui-monospace, monospace;
  }
  .brand {
    color: var(--neon-cyan, #00e5ff);
    font-weight: 700;
  }
  .footer-legal {
    margin-top: 0.5rem;
    font-size: 0.65rem;
    color: var(--text-muted, #9ca3af);
    line-height: 1.5;
  }
  .legal-link {
    color: var(--neon-cyan, #00e5ff);
    text-decoration: underline;
    text-decoration-color: rgba(0, 229, 255, 0.35);
    cursor: pointer;
    font-weight: 700;
  }
  .legal-link:hover {
    color: var(--neon-cyan, #00e5ff);
    text-decoration-color: var(--neon-cyan, #00e5ff);
  }
</style>

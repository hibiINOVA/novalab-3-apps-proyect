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
    font-size: 0.75rem;
    color: var(--nv-text-muted, #6b7280);
    text-align: center;
    letter-spacing: 0.02em;
    text-transform: uppercase;
  }
  .brand {
    color: var(--nv-accent, #00ff87);
    font-weight: 700;
  }
  .footer-legal {
    margin-top: 0.5rem;
    font-size: 0.7rem;
    color: var(--nv-text-muted, #9ca3af);
    line-height: 1.5;
  }
  .legal-link {
    color: var(--nv-accent, #00ff87);
    text-decoration: underline;
    cursor: pointer;
    font-weight: 600;
  }
  .legal-link:hover {
    color: #00e675;
  }
</style>

<script lang="ts">
  import Head from "$lib/components/Head.svelte";
</script>

<Head
  title="Accès restreint — Plinkk"
  description="Cette route n'est pas disponible sur ce domaine personnalisé."
/>

<main class="reserved-page">
  <section class="reserved-card" aria-labelledby="reserved-title">
    <div class="badge">409 · Domaine personnalisé</div>
    <h1 id="reserved-title">Accès restreint</h1>
    <p>
      Ce domaine est configuré pour afficher une page Plinkk spécifique. La
      ressource demandée n’est pas accessible depuis ce domaine.
    </p>
    <div class="actions">
      <a href="/" class="primary">Retour à l’accueil</a>
      <a href="https://plinkk.fr" class="secondary">Aller sur Plinkk.fr</a>
    </div>
  </section>
</main>

<style>
  .reserved-page {
    box-sizing: border-box;
    display: grid;
    min-height: 100dvh;
    place-items: center;
    padding: 1.25rem;
    background: radial-gradient(circle at top, #171d35 0%, #080a12 65%);
    color: #f8fafc;
  }

  .reserved-card {
    box-sizing: border-box;
    width: min(100%, 34rem);
    padding: clamp(1.5rem, 5vw, 2.5rem);
    border: 1px solid rgb(139 92 246 / 28%);
    border-radius: 1.25rem;
    background: rgb(17 21 34 / 92%);
    box-shadow: 0 1.5rem 4rem rgb(0 0 0 / 45%);
    overflow-wrap: anywhere;
  }

  .badge {
    display: inline-flex;
    align-items: center;
    padding: 0.3rem 0.75rem;
    border-radius: 9999px;
    background: rgb(139 92 246 / 16%);
    color: #c4b5fd;
    font-size: 0.8rem;
    font-weight: 600;
    margin-bottom: 1rem;
  }

  h1 {
    margin: 0 0 0.75rem;
    font-size: clamp(1.5rem, 5vw, 2rem);
  }

  p {
    margin: 0;
    color: #cbd5e1;
    line-height: 1.6;
  }

  .actions {
    display: flex;
    flex-wrap: wrap;
    gap: 0.75rem;
    margin-top: 1.5rem;
  }

  a {
    display: inline-flex;
    min-height: 2.75rem;
    align-items: center;
    justify-content: center;
    padding: 0.6rem 1.15rem;
    border-radius: 0.75rem;
    font-weight: 600;
    text-decoration: none;
    transition: opacity 0.2s ease;
  }

  a:hover {
    opacity: 0.9;
  }

  .primary {
    background: #8b5cf6;
    color: #ffffff;
  }

  .secondary {
    border: 1px solid rgb(148 163 184 / 25%);
    color: #e2e8f0;
  }
</style>

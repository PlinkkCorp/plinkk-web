<script lang="ts">
  let { reason, until }: { reason: string; until: string | null } = $props();

  const formattedUntil = $derived(
    until
      ? new Intl.DateTimeFormat("fr-FR", {
          dateStyle: "long",
          timeStyle: "short",
        }).format(new Date(until))
      : null,
  );
</script>

<svelte:head>
  <title>Profil indisponible — Plinkk</title>
</svelte:head>

<main class="banned-page">
  <section class="banned-card" aria-labelledby="banned-title">
    <h1 id="banned-title">Profil indisponible</h1>
    <p>Ce profil n’est actuellement pas accessible.</p>
    <p><strong>Motif :</strong> {reason}</p>
    {#if formattedUntil}
      <p><strong>Fin de la suspension :</strong> {formattedUntil}</p>
    {/if}
    <a href="/">Retour à Plinkk</a>
  </section>
</main>

<style>
  .banned-page {
    box-sizing: border-box;
    display: grid;
    min-height: 100dvh;
    place-items: center;
    padding: 1.25rem;
    background: #080a12;
    color: #f8fafc;
  }

  .banned-card {
    box-sizing: border-box;
    width: min(100%, 34rem);
    padding: clamp(1.5rem, 5vw, 2.5rem);
    border: 1px solid rgb(248 113 113 / 30%);
    border-radius: 1.25rem;
    background: #111522;
    overflow-wrap: anywhere;
  }

  h1 {
    margin-top: 0;
    font-size: clamp(1.5rem, 5vw, 2rem);
  }

  p {
    color: #cbd5e1;
    line-height: 1.6;
  }

  a {
    display: inline-flex;
    min-height: 2.75rem;
    align-items: center;
    margin-top: 0.75rem;
    color: #c4b5fd;
  }
</style>

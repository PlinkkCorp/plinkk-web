<script lang="ts">
  let {
    username,
    identifier,
    errorMessage,
  }: {
    username: string;
    identifier?: string;
    errorMessage?: string;
  } = $props();
</script>

<svelte:head>
  <title>Page protégée - Plinkk</title>
</svelte:head>

<main class="access-page">
  <section class="access-card" aria-labelledby="password-title">
    <img
      class="logo"
      src="https://cdn.plinkk.fr/plinkk-image/logo.svg"
      alt="Plinkk"
    />
    <h1 id="password-title">Page protégée</h1>
    <p>Cette page est privée. Saisis son mot de passe pour continuer.</p>
    <form method="POST" action="/plinkk/verify-password">
      <input type="hidden" name="username" value={username} />
      <input type="hidden" name="identifier" value={identifier ?? ""} />
      <label for="profile-password">Mot de passe</label>
      <input
        id="profile-password"
        name="password"
        type="password"
        autocomplete="current-password"
        required
      />
      {#if errorMessage}
        <p class="form-error" role="alert">{errorMessage}</p>
      {/if}
      <button type="submit">Déverrouiller la page</button>
    </form>
  </section>
</main>

<style>
  .access-page {
    box-sizing: border-box;
    display: grid;
    min-height: 100dvh;
    place-items: center;
    padding: 1.25rem;
    background: #080a12;
    color: #f8fafc;
  }

  .access-card {
    box-sizing: border-box;
    width: min(100%, 28rem);
    padding: clamp(1.5rem, 5vw, 2.5rem);
    border: 1px solid rgb(148 163 184 / 20%);
    border-radius: 1.25rem;
    background: #111522;
    box-shadow: 0 1.5rem 4rem rgb(0 0 0 / 35%);
  }

  .logo {
    width: 2.5rem;
    height: 2.5rem;
    margin-bottom: 1.5rem;
  }

  h1 {
    margin: 0;
    font-size: clamp(1.5rem, 5vw, 2rem);
  }

  p {
    color: #cbd5e1;
    line-height: 1.6;
  }

  form {
    display: grid;
    gap: 0.75rem;
    margin-top: 1.5rem;
  }

  label {
    font-size: 0.9rem;
    font-weight: 600;
  }

  input[type="password"] {
    box-sizing: border-box;
    width: 100%;
    min-width: 0;
    padding: 0.8rem 0.9rem;
    border: 1px solid #475569;
    border-radius: 0.65rem;
    background: #080a12;
    color: inherit;
  }

  button {
    min-height: 2.8rem;
    margin-top: 0.4rem;
    border: 0;
    border-radius: 0.65rem;
    background: #8b5cf6;
    color: white;
    font: inherit;
    font-weight: 700;
    cursor: pointer;
  }

  .form-error {
    margin: 0;
    color: #fca5a5;
  }
</style>

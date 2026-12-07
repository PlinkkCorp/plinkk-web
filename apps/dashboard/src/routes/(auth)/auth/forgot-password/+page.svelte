<script lang="ts">
  import { enhance } from "$app/forms";
  import { Button, Callout, FormInput } from "@kotbo/ui";
  import type { ActionData, PageData } from "./$types";

  let { data, form }: { data: PageData; form: ActionData } = $props();

  let email = $state("");
  let loading = $state(false);
  let clientError = $state<string | null>(null);

  $effect(() => {
    email = form?.email || data.email || "";
  });

  $effect(() => {
    if (form?.error || form?.success) {
      loading = false;
    }
  });

  let isSuccess = $derived(Boolean(form?.success || data.success));
  let displayError = $derived(clientError || form?.error || data.error || null);
</script>

<svelte:head>
  <title>Mot de passe oublié — Plinkk</title>
</svelte:head>

<div class="fixed inset-0 overflow-hidden pointer-events-none">
  <div class="orb w-150 h-150 bg-violet-600/30 -top-48 -left-48 animate-float"></div>
  <div class="orb w-125 h-125 bg-indigo-600/20 top-1/4 right-0 animate-float-delayed"></div>
</div>

<main class="relative min-h-screen bg-slate-950 text-white flex items-center justify-center p-4 sm:p-6 overflow-x-clip">
  <div class="w-full max-w-md min-w-0">
    <a
      href="/login"
      class="inline-flex items-center gap-2 text-slate-400 hover:text-white text-sm font-medium mb-6 transition-colors group"
    >
      <svg
        class="h-4 w-4 transition-transform group-hover:-translate-x-1"
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
      >
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7" />
      </svg>
      Retour à la connexion
    </a>

    <div class="text-center mb-8">
      <div class="inline-flex items-center gap-3">
        <div class="relative">
          <div class="absolute inset-0 bg-linear-to-r from-violet-600 to-indigo-600 rounded-2xl blur-lg opacity-50"></div>
          <img
            src="https://cdn.plinkk.fr/plinkk-image/logo.svg"
            alt="Plinkk"
            class="relative h-12 w-12 rounded-2xl"
          />
        </div>
        <span class="text-2xl font-bold bg-linear-to-r from-white to-slate-300 bg-clip-text text-transparent">
          Plinkk
        </span>
      </div>
      <h1 class="mt-6 text-xl font-bold text-white">Mot de passe oublié ?</h1>
      <p class="mt-2 text-slate-400 text-sm">
        Entrez votre e-mail pour recevoir un lien de réinitialisation.
      </p>
    </div>

    <div class="bg-slate-900/80 backdrop-blur-2xl border border-white/10 rounded-3xl shadow-2xl p-5 sm:p-8">
      {#if isSuccess}
        <div class="text-center space-y-4">
          <div class="w-16 h-16 bg-emerald-500/10 rounded-full flex items-center justify-center mx-auto text-emerald-400">
            <svg class="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <h2 class="text-lg font-semibold text-white">Lien envoyé !</h2>
          <p class="text-sm text-slate-400">
            Si un compte existe avec cet e-mail, vous recevrez un lien de réinitialisation d'ici quelques instants.
          </p>
          <Button href="/login" variant="secondary" fullWidth>
            Retour à la connexion
          </Button>
        </div>
      {:else}
        <form
          method="POST"
          class="space-y-6"
          novalidate
          use:enhance={({ cancel }) => {
            const trimmed = email.trim();
            if (!trimmed || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
              clientError = "E-mail invalide.";
              cancel();
              return;
            }
            clientError = null;
            loading = true;
            return async ({ update }) => {
              loading = false;
              await update();
            };
          }}
        >
          <input type="hidden" name="email" value={email} />
          <FormInput
            id="email"
            type="email"
            label="Adresse e-mail"
            required
            autocomplete="email"
            bind:value={email}
            oninput={() => (clientError = null)}
            className="w-full"
            placeholder="vous@exemple.com"
          />

          {#if displayError}
            <Callout variant="danger">{displayError}</Callout>
          {/if}

          <Button type="submit" variant="primary" fullWidth {loading}>
            {loading ? "Envoi..." : "Envoyer le lien"}
          </Button>
        </form>
      {/if}
    </div>
  </div>
</main>

<style>
  @keyframes float {
    0%, 100% { transform: translateY(0) rotate(0deg); }
    50% { transform: translateY(-20px) rotate(5deg); }
  }
  .orb {
    position: absolute;
    border-radius: 50%;
    filter: blur(80px);
    opacity: 0.5;
    pointer-events: none;
  }
  .animate-float {
    animation: float 6s ease-in-out infinite;
  }
  .animate-float-delayed {
    animation: float 7s ease-in-out infinite;
    animation-delay: 1s;
  }
</style>

<script lang="ts">
  import { enhance } from "$app/forms";
  import { Button, Callout, FormInput } from "@kotbo/ui";
  import type { ActionData, PageData } from "./$types";

  let { data, form }: { data: PageData; form: ActionData } = $props();

  let password = $state("");
  let confirmPassword = $state("");
  let showPassword = $state(false);
  let loading = $state(false);
  let clientError = $state<string | null>(null);

  $effect(() => {
    if (form?.error) {
      loading = false;
    }
  });

  let displayError = $derived(clientError || form?.error || data.error || null);
</script>

<svelte:head>
  <title>Réinitialisation du mot de passe — Plinkk</title>
</svelte:head>

<div class="fixed inset-0 overflow-hidden pointer-events-none">
  <div class="orb w-150 h-150 bg-emerald-600/20 -top-48 -left-48 animate-float"></div>
  <div class="orb w-125 h-125 bg-teal-600/20 top-1/4 right-0 animate-float-delayed"></div>
</div>

<main class="relative min-h-screen bg-slate-950 text-white flex items-center justify-center p-4 sm:p-6 overflow-x-clip">
  <div class="w-full max-w-md min-w-0">
    <div class="text-center mb-8">
      <div class="inline-flex items-center gap-3">
        <div class="relative">
          <div class="absolute inset-0 bg-linear-to-r from-emerald-600 to-teal-600 rounded-2xl blur-lg opacity-50"></div>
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
      <h1 class="mt-6 text-xl font-bold text-white">Nouveau mot de passe</h1>
      <p class="mt-2 text-slate-400 text-sm">Choisissez un mot de passe robuste.</p>
    </div>

    <div class="bg-slate-900/80 backdrop-blur-2xl border border-white/10 rounded-3xl shadow-2xl p-5 sm:p-8">
      <form
        method="POST"
        class="space-y-5"
        novalidate
        use:enhance={({ cancel }) => {
          if (!password || !confirmPassword) {
            clientError = "Tous les champs sont requis.";
            cancel();
            return;
          }
          if (password.length < 8) {
            clientError = "Le mot de passe doit faire au moins 8 caractères.";
            cancel();
            return;
          }
          if (password !== confirmPassword) {
            clientError = "Les mots de passe ne correspondent pas.";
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
        <input type="hidden" name="token" value={data.token} />
        <input type="hidden" name="password" value={password} />
        <input type="hidden" name="confirmPassword" value={confirmPassword} />

        <div class="space-y-2">
          <label for="password" class="block text-sm font-medium text-slate-300">
            Nouveau mot de passe
          </label>
          <div class="relative">
            <FormInput
              id="password"
              type={showPassword ? "text" : "password"}
              required
              autocomplete="new-password"
              bind:value={password}
              oninput={() => (clientError = null)}
              className="w-full pr-12"
              placeholder="Minimum 8 caractères"
            />
            <button
              type="button"
              aria-label={showPassword ? "Masquer" : "Afficher"}
              onclick={() => (showPassword = !showPassword)}
              class="absolute inset-y-0 right-0 pr-4 flex items-center text-slate-500 hover:text-slate-300 transition-colors"
            >
              <svg class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
              </svg>
            </button>
          </div>
        </div>

        <FormInput
          id="confirmPassword"
          type={showPassword ? "text" : "password"}
          label="Confirmer le mot de passe"
          required
          autocomplete="new-password"
          bind:value={confirmPassword}
          oninput={() => (clientError = null)}
          className="w-full"
          placeholder="Confirmez votre mot de passe"
        />

        {#if displayError}
          <Callout variant="danger">{displayError}</Callout>
        {/if}

        <Button type="submit" variant="primary" fullWidth {loading}>
          {loading ? "Réinitialisation..." : "Réinitialiser"}
        </Button>
      </form>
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

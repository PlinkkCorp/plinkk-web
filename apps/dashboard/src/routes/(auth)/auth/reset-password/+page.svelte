<script lang="ts">
  import { enhance } from "$app/forms";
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

<main class="relative min-h-screen bg-slate-950 text-white flex items-center justify-center p-4 sm:p-6">
  <div class="w-full max-w-md">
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

    <div class="bg-slate-900/80 backdrop-blur-2xl border border-white/10 rounded-3xl shadow-2xl p-6 sm:p-8">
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

        <div class="space-y-2">
          <label for="password" class="block text-sm font-medium text-slate-300">
            Nouveau mot de passe
          </label>
          <div class="relative">
            <div class="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
              <svg class="h-5 w-5 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
              </svg>
            </div>
            <input
              id="password"
              type={showPassword ? "text" : "password"}
              name="password"
              required
              minlength="8"
              autocomplete="new-password"
              bind:value={password}
              oninput={() => (clientError = null)}
              class="w-full bg-slate-800/60 border border-white/10 focus:border-violet-500 focus:ring-4 focus:ring-violet-500/10 outline-none pl-12 pr-12 py-3.5 rounded-xl text-white placeholder-slate-500 transition-all"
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

        <div class="space-y-2">
          <label for="confirmPassword" class="block text-sm font-medium text-slate-300">
            Confirmer le mot de passe
          </label>
          <div class="relative">
            <div class="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
              <svg class="h-5 w-5 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
              </svg>
            </div>
            <input
              id="confirmPassword"
              type={showPassword ? "text" : "password"}
              name="confirmPassword"
              required
              minlength="8"
              autocomplete="new-password"
              bind:value={confirmPassword}
              oninput={() => (clientError = null)}
              class="w-full bg-slate-800/60 border border-white/10 focus:border-violet-500 focus:ring-4 focus:ring-violet-500/10 outline-none pl-12 pr-4 py-3.5 rounded-xl text-white placeholder-slate-500 transition-all"
              placeholder="Confirmez votre mot de passe"
            />
          </div>
        </div>

        {#if displayError}
          <div class="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-sm">
            {displayError}
          </div>
        {/if}

        <button
          type="submit"
          disabled={loading}
          class="w-full bg-linear-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 active:scale-[0.98] py-3.5 rounded-xl text-white font-semibold shadow-lg shadow-violet-500/20 transition-all disabled:opacity-50"
        >
          {loading ? "Réinitialisation..." : "Réinitialiser"}
        </button>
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

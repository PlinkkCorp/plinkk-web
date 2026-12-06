<script lang="ts">
  import { enhance } from "$app/forms";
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

<main class="relative min-h-screen bg-slate-950 text-white flex items-center justify-center p-4 sm:p-6">
  <div class="w-full max-w-md">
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

    <div class="bg-slate-900/80 backdrop-blur-2xl border border-white/10 rounded-3xl shadow-2xl p-6 sm:p-8">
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
          <a
            href="/login"
            class="block w-full py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-semibold transition-colors"
          >
            Retour à la connexion
          </a>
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
          <div class="space-y-2">
            <label for="email" class="block text-sm font-medium text-slate-300">Adresse e-mail</label>
            <div class="relative">
              <div class="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                <svg class="h-5 w-5 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                </svg>
              </div>
              <input
                id="email"
                type="email"
                name="email"
                required
                autocomplete="email"
                bind:value={email}
                oninput={() => (clientError = null)}
                class="w-full bg-slate-800/60 border border-white/10 focus:border-violet-500 focus:ring-4 focus:ring-violet-500/10 outline-none pl-12 pr-4 py-3.5 rounded-xl text-white placeholder-slate-500 transition-all"
                placeholder="vous@exemple.com"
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
            {loading ? "Envoi..." : "Envoyer le lien"}
          </button>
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

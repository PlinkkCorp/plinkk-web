<script lang="ts">
  import { enhance } from "$app/forms";
  import { onMount } from "svelte";
  import type { ActionData, PageData } from "./$types";

  let { data, form }: { data: PageData; form: ActionData } = $props();

  let totp = $state("");
  let loading = $state(false);
  let remaining = $state(30 - (Math.floor(Date.now() / 1000) % 30));
  let inputRef = $state<HTMLInputElement | null>(null);

  $effect(() => {
    if (form?.error) {
      loading = false;
    }
  });

  onMount(() => {
    inputRef?.focus();
    const interval = setInterval(() => {
      remaining = 30 - (Math.floor(Date.now() / 1000) % 30);
    }, 1000);
    return () => clearInterval(interval);
  });

  function handleInput(e: Event) {
    const target = e.currentTarget as HTMLInputElement;
    totp = target.value.replace(/\D/g, "").slice(0, 6);
    target.value = totp;
  }
</script>

<svelte:head>
  <title>Authentification à deux facteurs (2FA) — Plinkk</title>
</svelte:head>

<div class="fixed inset-0 overflow-hidden pointer-events-none">
  <div class="orb w-150 h-150 bg-violet-600/25 -top-48 -left-48 animate-float"></div>
  <div class="orb w-125 h-125 bg-indigo-600/20 top-1/4 right-0 animate-float-delayed"></div>
</div>

<main class="relative min-h-screen bg-slate-950 text-white flex items-center justify-center p-4 sm:p-6">
  <div class="w-full max-w-md">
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
      <h1 class="mt-6 text-xl font-bold text-white">Vérification 2FA</h1>
      <p class="mt-2 text-slate-400 text-sm">
        Saisissez le code à 6 chiffres de votre application d'authentification.
      </p>
    </div>

    <div class="bg-slate-900/80 backdrop-blur-2xl border border-white/10 rounded-3xl shadow-2xl p-6 sm:p-8">
      <form
        method="POST"
        class="space-y-5"
        use:enhance={() => {
          loading = true;
          return async ({ update }) => {
            loading = false;
            await update();
          };
        }}
      >
        <input type="hidden" name="returnTo" value={data.returnTo} />

        <div class="space-y-2">
          <div class="flex items-center justify-between">
            <label for="totp" class="block text-sm font-medium text-slate-300">
              Code d'authentification
            </label>
            <span class="text-xs font-mono text-slate-400 tabular-nums">
              Renouvellement dans {remaining}s
            </span>
          </div>
          <input
            bind:this={inputRef}
            id="totp"
            name="totp"
            type="text"
            inputmode="numeric"
            maxlength="6"
            required
            autocomplete="one-time-code"
            value={totp}
            oninput={handleInput}
            placeholder="000000"
            class="w-full bg-slate-800/60 border {form?.error
              ? 'border-rose-500 ring-2 ring-rose-500/20'
              : 'border-white/10 focus:border-violet-500 focus:ring-4 focus:ring-violet-500/10'} outline-none px-4 py-4 rounded-xl text-white text-center text-2xl font-mono tracking-[0.4em] placeholder-slate-600 transition-all"
          />
        </div>

        {#if form?.error}
          <div class="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-sm">
            {form.error}
          </div>
        {/if}

        <div class="flex gap-3 pt-1">
          <a
            href="/login"
            class="flex-1 text-center py-3.5 rounded-xl border border-white/10 text-slate-300 hover:text-white hover:bg-slate-800/60 font-medium text-sm transition-colors"
          >
            Annuler
          </a>
          <button
            type="submit"
            disabled={loading || totp.length !== 6}
            class="flex-1 bg-linear-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 active:scale-[0.98] py-3.5 rounded-xl text-white font-semibold text-sm shadow-lg shadow-violet-500/20 transition-all disabled:opacity-50"
          >
            {loading ? "Vérification..." : "Confirmer"}
          </button>
        </div>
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

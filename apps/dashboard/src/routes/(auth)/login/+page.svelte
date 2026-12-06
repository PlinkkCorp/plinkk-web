<script lang="ts">
  import { enhance } from "$app/forms";
  import { onMount } from "svelte";
  import type { ActionData, PageData } from "./$types";

  let { data, form }: { data: PageData; form: ActionData } = $props();

  let showPassword = $state(false);
  let loading = $state(false);
  let googleError = $state<string | null>(null);
  let stepOverride = $state<string | null>(null);
  let email = $state("");
  let googleBtnContainer = $state<HTMLDivElement | null>(null);

  $effect(() => {
    email = form?.email || data.email || "";
  });

  $effect(() => {
    if (form?.error) {
      loading = false;
    }
  });

  let step = $derived(stepOverride ?? form?.step ?? data.step ?? "choice");
  let displayError = $derived(googleError || form?.error || data.error || null);

  async function handleGoogleCredentialResponse(response: { credential: string }) {
    googleError = null;
    loading = true;
    try {
      const res = await fetch("/auth/google/callback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ credential: response.credential })
      });
      const result = await res.json();
      if (res.ok && result.success) {
        window.location.href = result.redirect || "/";
      } else {
        googleError = "Erreur lors de la connexion avec Google.";
        loading = false;
      }
    } catch {
      googleError = "Erreur réseau lors de la connexion avec Google.";
      loading = false;
    }
  }

  onMount(() => {
    if (!data.googleClientId) return;

    const initGoogle = () => {
      const g = (window as unknown as {
        google?: {
          accounts?: {
            id?: {
              initialize: (opts: Record<string, unknown>) => void;
              renderButton: (el: HTMLElement, opts: Record<string, unknown>) => void;
            };
          };
        };
      }).google;
      if (!g?.accounts?.id || !googleBtnContainer) return;
      g.accounts.id.initialize({
        client_id: data.googleClientId,
        callback: handleGoogleCredentialResponse,
        auto_prompt: false
      });
      g.accounts.id.renderButton(googleBtnContainer, {
        type: "standard",
        shape: "rectangular",
        theme: "filled_black",
        text: "continue_with",
        size: "large",
        logo_alignment: "left",
        width: googleBtnContainer.offsetWidth || 360
      });
    };

    const existingScript = document.querySelector('script[src="https://accounts.google.com/gsi/client"]');
    if (existingScript) {
      initGoogle();
    } else {
      const script = document.createElement("script");
      script.src = "https://accounts.google.com/gsi/client";
      script.async = true;
      script.defer = true;
      script.onload = initGoogle;
      document.head.appendChild(script);
    }
  });
</script>

<svelte:head>
  <title>Connexion — Plinkk</title>
</svelte:head>

<div class="fixed inset-0 overflow-hidden pointer-events-none">
  <div class="absolute w-150 h-150 bg-violet-600/30 -top-48 -left-48 blur-[80px] rounded-full animate-float"></div>
  <div class="absolute w-125 h-125 bg-indigo-600/20 top-1/4 right-0 blur-[80px] rounded-full animate-float-delayed"></div>
  <div class="absolute w-100 h-100 bg-fuchsia-600/20 bottom-0 left-1/4 blur-[80px] rounded-full animate-pulse opacity-50"></div>
</div>

<main class="relative min-h-screen flex items-center justify-center p-4 sm:p-6 bg-slate-950 text-white font-sans">
  <div class="w-full max-w-md">
    <a
      href="https://plinkk.fr"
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
      Retour à l'accueil
    </a>

    <div class="text-center mb-8">
      <a href="/" class="inline-flex items-center gap-3 group">
        <div class="relative">
          <div class="absolute inset-0 bg-linear-to-r from-violet-600 to-indigo-600 rounded-2xl blur-lg opacity-50 group-hover:opacity-75 transition-opacity"></div>
          <img
            src="https://cdn.plinkk.fr/plinkk-image/logo.svg"
            alt="Plinkk"
            class="relative h-12 w-12 rounded-2xl shadow-2xl"
          />
        </div>
        <span class="text-2xl font-bold bg-linear-to-r from-white to-slate-300 bg-clip-text text-transparent">
          Plinkk
        </span>
      </a>
      <p class="mt-4 text-slate-400 text-sm">Créez votre page de liens personnalisée</p>
    </div>

    <div class="bg-slate-900/80 backdrop-blur-2xl border border-white/10 rounded-3xl shadow-2xl overflow-hidden">
      <div class="border-b border-white/10">
        <div class="py-4 text-center text-sm font-semibold text-white border-b-2 border-violet-500">
          Connexion
        </div>
      </div>

      <div class="p-6 sm:p-8 space-y-6">
        {#if data.message}
          <div class="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-sm">
            {data.message}
          </div>
        {/if}

        {#if step === "choice" || !email}
          <div class="space-y-6">
            {#if data.googleClientId}
              <div bind:this={googleBtnContainer} class="w-full min-h-[44px] flex justify-center"></div>

              <div class="relative py-1">
                <div class="absolute inset-0 flex items-center">
                  <div class="w-full border-t border-white/10"></div>
                </div>
                <div class="relative flex justify-center text-xs uppercase">
                  <span class="bg-slate-900 px-3 text-slate-500">ou</span>
                </div>
              </div>
            {/if}

            <form
              method="POST"
              action="?/email"
              use:enhance={() => {
                loading = true;
                googleError = null;
                stepOverride = null;
                return async ({ update }) => {
                  loading = false;
                  await update();
                };
              }}
            >
              <input type="hidden" name="returnTo" value={data.returnTo} />
              <div class="space-y-4">
                <div class="space-y-2">
                  <label for="email" class="block text-sm font-medium text-slate-300">
                    Adresse e-mail
                  </label>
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
                      class="w-full bg-slate-800/60 border border-white/10 focus:border-violet-500 focus:ring-4 focus:ring-violet-500/10 outline-none pl-12 pr-4 py-3.5 rounded-xl text-white placeholder-slate-500 transition-all"
                      placeholder="vous@exemple.com"
                    />
                  </div>
                </div>

                {#if displayError}
                  <p class="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-sm animate-shake">
                    {displayError}
                  </p>
                {/if}

                <button
                  type="submit"
                  disabled={loading}
                  class="w-full bg-linear-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 active:scale-[0.98] py-3.5 rounded-xl text-white font-semibold shadow-lg shadow-violet-500/20 transition-all disabled:opacity-50"
                >
                  {loading ? "Chargement..." : "Continuer"}
                </button>
              </div>
            </form>
          </div>
        {:else}
          <form
            method="POST"
            action="?/login"
            use:enhance={() => {
              loading = true;
              googleError = null;
              stepOverride = null;
              return async ({ update }) => {
                loading = false;
                await update();
              };
            }}
          >
            <input type="hidden" name="returnTo" value={data.returnTo} />
            <input type="hidden" name="email" value={email} />

            <div class="space-y-5">
              <div class="space-y-1">
                <p class="text-xs uppercase tracking-wider text-slate-500">Connexion par mot de passe</p>
                <p class="text-sm text-slate-300 truncate">{email}</p>
              </div>

              <div class="space-y-2">
                <label for="password" class="block text-sm font-medium text-slate-300">
                  Mot de passe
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
                    autocomplete="current-password"
                    class="w-full bg-slate-800/60 border border-white/10 focus:border-violet-500 focus:ring-4 focus:ring-violet-500/10 outline-none pl-12 pr-12 py-3.5 rounded-xl text-white placeholder-slate-500 transition-all"
                    placeholder="••••••••"
                  />
                  <button
                    type="button"
                    aria-label={showPassword ? "Masquer le mot de passe" : "Afficher le mot de passe"}
                    onclick={() => (showPassword = !showPassword)}
                    class="absolute inset-y-0 right-0 pr-4 flex items-center text-slate-500 hover:text-slate-300 transition-colors"
                  >
                    {#if showPassword}
                      <svg class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
                      </svg>
                    {:else}
                      <svg class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                      </svg>
                    {/if}
                  </button>
                </div>
              </div>

              <div class="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onclick={() => (stepOverride = "choice")}
                  class="text-xs text-slate-400 hover:text-slate-300 transition-colors"
                >
                  Changer d'email
                </button>
                <a
                  href="/auth/forgot-password"
                  class="text-xs text-violet-400 hover:text-violet-300 transition-colors"
                >
                  Mot de passe oublié ?
                </a>
              </div>

              {#if displayError}
                <p class="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-sm animate-shake">
                  {displayError}
                </p>
              {/if}

              <button
                type="submit"
                disabled={loading}
                class="w-full bg-linear-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 active:scale-[0.98] py-3.5 rounded-xl text-white font-semibold shadow-lg shadow-violet-500/20 transition-all disabled:opacity-50"
              >
                {loading ? "Connexion..." : "Se connecter"}
              </button>
            </div>
          </form>
        {/if}

        <div class="text-center pt-2">
          <p class="text-sm text-slate-400">
            Pas encore de compte ?
            <a
              href="/join"
              class="text-violet-400 hover:text-violet-300 font-medium ml-1 transition-colors underline underline-offset-2"
            >
              Continuer avec Email (OTP)
            </a>
          </p>
        </div>
      </div>
    </div>

    <div class="mt-8 text-center">
      <p class="text-xs text-slate-500">© 2026 Plinkk. Tous droits réservés.</p>
    </div>
  </div>
</main>

<style>
  @keyframes float {
    0%, 100% { transform: translateY(0) rotate(0deg); }
    50% { transform: translateY(-20px) rotate(5deg); }
  }
  @keyframes float-delayed {
    0%, 100% { transform: translateY(0) rotate(0deg); }
    50% { transform: translateY(-15px) rotate(-5deg); }
  }
  .animate-float {
    animation: float 6s ease-in-out infinite;
  }
  .animate-float-delayed {
    animation: float-delayed 7s ease-in-out infinite;
    animation-delay: 1s;
  }
  :global(.animate-shake) {
    animation: shake 0.4s cubic-bezier(0.36, 0.07, 0.19, 0.97) both;
  }
  @keyframes shake {
    0%, 100% { transform: translateX(0); }
    20% { transform: translateX(-8px); }
    40% { transform: translateX(8px); }
    60% { transform: translateX(-4px); }
    80% { transform: translateX(4px); }
  }
</style>

<script lang="ts">
  import { enhance } from "$app/forms";
  import { onMount } from "svelte";
  import { Button, Callout, FormInput } from "@kotbo/ui";
  import type { ActionData, PageData } from "./$types";

  let { data, form }: { data: PageData; form: ActionData } = $props();

  let showPassword = $state(false);
  let loading = $state(false);
  let googleError = $state<string | null>(null);
  let stepOverride = $state<string | null>(null);
  let email = $state("");
  let password = $state("");
  let googleBtnContainer = $state<HTMLDivElement | null>(null);
  let isDark = $state(false);

  function toggleTheme() {
    isDark = !isDark;
    const next = isDark ? "dark" : "light";
    try {
      localStorage.setItem("plinkk-theme", next);
    } catch {
      // ignore storage errors
    }
    document.documentElement.classList.toggle("dark", isDark);
    document.documentElement.dataset.theme = next;
  }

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
    isDark = document.documentElement.classList.contains("dark");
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
        theme: "outline",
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

<main class="relative min-h-screen flex items-center justify-center p-4 sm:p-6 bg-[#F7F7F8] dark:bg-[#09090B] text-[#111113] dark:text-[#FAFAFA] font-sans overflow-x-clip">
  <button
    type="button"
    onclick={toggleTheme}
    aria-label={isDark ? "Passer en mode clair" : "Passer en mode sombre"}
    class="fixed top-4 right-4 z-20 inline-flex h-9 w-9 items-center justify-center rounded-md border border-[#E4E4E7] dark:border-[#27272D] bg-[#FFFFFF] dark:bg-[#16161A] text-[#52525B] dark:text-[#A1A1AA] hover:bg-[#F1F1F4] dark:hover:bg-[#202026] hover:text-[#111113] dark:hover:text-[#FAFAFA] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB] dark:focus-visible:outline-[#3B82F6]"
  >
    {#if isDark}
      <svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
        <circle cx="12" cy="12" r="4" />
        <path stroke-linecap="round" d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32l1.41 1.41M2 12h2m16 0h2M4.93 19.07l1.41-1.41m11.32-11.32l1.41-1.41" />
      </svg>
    {:else}
      <svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
        <path stroke-linecap="round" stroke-linejoin="round" d="M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z" />
      </svg>
    {/if}
  </button>

  <div class="relative w-full max-w-md min-w-0">
    <a
      href="https://plinkk.fr"
      class="inline-flex items-center gap-2 text-[#52525B] dark:text-[#A1A1AA] hover:text-[#111113] dark:hover:text-[#FAFAFA] text-sm font-medium mb-6 transition-colors group rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB] dark:focus-visible:outline-[#3B82F6]"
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
      <a
        href="/"
        class="inline-flex items-center gap-3 group rounded-md focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#2563EB] dark:focus-visible:outline-[#3B82F6]"
      >
        <img
          src="https://cdn.plinkk.fr/plinkk-image/logo.svg"
          alt="Plinkk"
          class="h-11 w-11 rounded-lg border border-[#E4E4E7] dark:border-[#27272D] bg-[#FFFFFF] dark:bg-[#16161A] p-0.5 shadow-[0_1px_2px_rgba(17,17,19,0.04)] transition-colors group-hover:border-[#D4D4D8] dark:group-hover:border-[#3F3F46]"
        />
        <span class="text-2xl font-bold tracking-[-0.025em] text-[#111113] dark:text-[#FAFAFA]">
          Plinkk
        </span>
      </a>
      <p class="mt-3 text-[#52525B] dark:text-[#A1A1AA] text-sm">Créez votre page de liens personnalisée</p>
    </div>

    <div class="bg-[#FFFFFF] dark:bg-[#16161A] border border-[#E4E4E7] dark:border-[#27272D] rounded-lg shadow-[0_1px_2px_rgba(17,17,19,0.04)] overflow-hidden">
      <div class="border-b border-[#ECECEF] dark:border-[#1F1F24]">
        <div class="py-4 text-center text-sm font-semibold text-[#111113] dark:text-[#FAFAFA] border-b-2 border-[#2563EB] dark:border-[#3B82F6]">
          Connexion
        </div>
      </div>

      <div class="p-5 sm:p-8 space-y-6">
        {#if data.message}
          <Callout variant="success">{data.message}</Callout>
        {/if}

        {#if step === "choice" || !email}
          <div class="space-y-6">
            {#if data.googleClientId}
              <div bind:this={googleBtnContainer} class="w-full min-h-[44px] flex justify-center overflow-hidden"></div>

              <div class="relative py-1">
                <div class="absolute inset-0 flex items-center">
                  <div class="w-full border-t border-[#ECECEF] dark:border-[#27272D]"></div>
                </div>
                <div class="relative flex justify-center text-xs">
                  <span class="bg-[#FFFFFF] dark:bg-[#16161A] px-3 text-[#71717A]">ou</span>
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
              <input type="hidden" name="email" value={email} />
              <div class="space-y-4">
                <FormInput
                  id="email"
                  type="email"
                  label="Adresse e-mail"
                  required
                  autocomplete="email"
                  bind:value={email}
                  className="w-full"
                  placeholder="vous@exemple.com"
                />

                {#if displayError}
                  <Callout variant="danger" class="animate-shake">{displayError}</Callout>
                {/if}

                <Button type="submit" variant="primary" fullWidth {loading}>
                  {loading ? "Chargement..." : "Continuer"}
                </Button>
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
            <input type="hidden" name="password" value={password} />

            <div class="space-y-5">
              <div class="space-y-1">
                <p class="text-xs font-medium text-[#71717A]">Connexion par mot de passe</p>
                <p class="text-sm text-[#111113] dark:text-[#FAFAFA] truncate font-medium">{email}</p>
              </div>

              <div class="space-y-2">
                <label for="password" class="block text-sm font-medium text-[#52525B] dark:text-[#A1A1AA]">
                  Mot de passe
                </label>
                <div class="relative">
                  <FormInput
                    id="password"
                    type={showPassword ? "text" : "password"}
                    required
                    autocomplete="current-password"
                    bind:value={password}
                    className="w-full pr-12"
                    placeholder="••••••••"
                  />
                  <button
                    type="button"
                    aria-label={showPassword ? "Masquer le mot de passe" : "Afficher le mot de passe"}
                    onclick={() => (showPassword = !showPassword)}
                    class="absolute inset-y-0 right-0 pr-4 flex items-center text-[#71717A] hover:text-[#111113] dark:hover:text-[#FAFAFA] transition-colors focus-visible:outline-2 focus-visible:outline-[#2563EB] dark:focus-visible:outline-[#3B82F6] rounded-r-md"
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

              <div class="flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onclick={() => (stepOverride = "choice")}
                  class="text-xs text-[#52525B] dark:text-[#A1A1AA] hover:text-[#111113] dark:hover:text-[#FAFAFA] transition-colors rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB] dark:focus-visible:outline-[#3B82F6]"
                >
                  Changer d'email
                </button>
                <a
                  href="/auth/forgot-password"
                  class="text-xs text-[#1D4ED8] dark:text-[#60A5FA] hover:text-[#1E40AF] dark:hover:text-[#93C5FD] font-medium transition-colors rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB] dark:focus-visible:outline-[#3B82F6]"
                >
                  Mot de passe oublié ?
                </a>
              </div>

              {#if displayError}
                <Callout variant="danger" class="animate-shake">{displayError}</Callout>
              {/if}

              <Button type="submit" variant="primary" fullWidth {loading}>
                {loading ? "Connexion..." : "Se connecter"}
              </Button>
            </div>
          </form>
        {/if}

        <div class="text-center pt-2">
          <p class="text-sm text-[#52525B] dark:text-[#A1A1AA]">
            Pas encore de compte ?
            <a
              href="/join"
              class="text-[#1D4ED8] dark:text-[#60A5FA] hover:text-[#1E40AF] dark:hover:text-[#93C5FD] font-medium ml-1 transition-colors underline underline-offset-2 rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB] dark:focus-visible:outline-[#3B82F6]"
            >
              Continuer avec Email (OTP)
            </a>
          </p>
        </div>
      </div>
    </div>

    <div class="mt-8 text-center">
      <p class="text-xs text-[#71717A]">© 2026 Plinkk. Tous droits réservés.</p>
    </div>
  </div>
</main>

<style>
  @media (prefers-reduced-motion: no-preference) {
    :global(.animate-shake) {
      animation: shake 0.4s cubic-bezier(0.36, 0.07, 0.19, 0.97) both;
    }
  }
  @keyframes shake {
    0%, 100% { transform: translateX(0); }
    20% { transform: translateX(-8px); }
    40% { transform: translateX(8px); }
    60% { transform: translateX(-4px); }
    80% { transform: translateX(4px); }
  }
</style>

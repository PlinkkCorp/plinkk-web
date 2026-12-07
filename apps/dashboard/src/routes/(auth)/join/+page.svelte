<script lang="ts">
  import { enhance } from "$app/forms";
  import { onMount } from "svelte";
  import { Button, Callout, FormInput } from "@kotbo/ui";
  import type { ActionData, PageData } from "./$types";

  let { data, form }: { data: PageData; form: ActionData } = $props();

  let email = $state("");
  let clientError = $state<string | null>(null);
  let loading = $state(false);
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

  let displayError = $derived(clientError || form?.error || data.error || null);

  async function handleGoogleCredentialResponse(response: { credential: string }) {
    clientError = null;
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
        clientError = "Erreur lors de la connexion avec Google.";
        loading = false;
      }
    } catch {
      clientError = "Erreur réseau lors de la connexion avec Google.";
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
        width: googleBtnContainer.offsetWidth || 320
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
  <title>Rejoindre Plinkk — Créez votre compte gratuit</title>
</svelte:head>

<main class="relative min-h-screen bg-[#F7F7F8] dark:bg-[#09090B] text-[#111113] dark:text-[#FAFAFA] flex flex-col items-center justify-center px-4 py-10 sm:py-12 overflow-x-clip">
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

  <div class="relative w-full max-w-sm min-w-0 fade-up">
    <div class="flex flex-col items-center mb-8">
      <a
        href="https://plinkk.fr"
        class="flex flex-col items-center group rounded-md focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#2563EB] dark:focus-visible:outline-[#3B82F6]"
      >
        <img
          src="https://cdn.plinkk.fr/plinkk-image/logo.svg"
          alt="Plinkk"
          class="w-11 h-11 rounded-lg border border-[#E4E4E7] dark:border-[#27272D] bg-[#FFFFFF] dark:bg-[#16161A] p-0.5 mb-3 shadow-[0_1px_2px_rgba(17,17,19,0.04)] transition-colors group-hover:border-[#D4D4D8] dark:group-hover:border-[#3F3F46]"
        />
        <span class="text-xl font-bold text-[#111113] dark:text-[#FAFAFA] tracking-[-0.025em]">Plinkk</span>
      </a>
      <p class="text-[#52525B] dark:text-[#A1A1AA] text-sm mt-1">Ton lien unique, partout.</p>
    </div>

    <div class="bg-[#FFFFFF] dark:bg-[#16161A] border border-[#E4E4E7] dark:border-[#27272D] rounded-lg p-5 sm:p-6 shadow-[0_1px_2px_rgba(17,17,19,0.04)]">
      <h1 class="text-lg font-semibold text-[#111113] dark:text-[#FAFAFA] tracking-[-0.02em] mb-1">Crée ton compte</h1>
      <p class="text-[#52525B] dark:text-[#A1A1AA] text-sm mb-6">Entre ton email, on s'occupe du reste.</p>

      {#if displayError}
        <Callout variant="danger" class="mb-5">{displayError}</Callout>
      {/if}

      <form
        method="POST"
        novalidate
        use:enhance={({ cancel }) => {
          const trimmed = email.trim();
          if (!trimmed || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
            clientError = "Adresse email invalide";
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
        <div class="mb-4">
          <FormInput
            type="email"
            id="email"
            label="Adresse email"
            bind:value={email}
            oninput={() => (clientError = null)}
            placeholder="toi@exemple.com"
            autocomplete="email"
            required
            className="w-full {clientError ? 'border-[#B91C1C]! dark:border-[#F87171]!' : ''}"
          />
        </div>

        <Button type="submit" variant="primary" fullWidth {loading} iconRight={loading ? "" : "arrow-right"}>
          {loading ? "Envoi en cours…" : "Continuer"}
        </Button>
      </form>

      <div class="flex items-center gap-3 my-5">
        <div class="flex-1 border-t border-[#ECECEF] dark:border-[#27272D]"></div>
        <span class="text-xs text-[#71717A]">ou</span>
        <div class="flex-1 border-t border-[#ECECEF] dark:border-[#27272D]"></div>
      </div>

      {#if data.googleClientId}
        <div bind:this={googleBtnContainer} class="mb-4 w-full min-h-[44px] flex justify-center overflow-hidden"></div>
      {/if}

      <Button href="/login" variant="secondary" fullWidth>
        Se connecter avec un mot de passe
      </Button>
    </div>

    <p class="text-center text-xs text-[#71717A] mt-5">
      En continuant, tu acceptes nos
      <a href="/terms" class="text-[#52525B] dark:text-[#A1A1AA] hover:text-[#111113] dark:hover:text-[#FAFAFA] underline underline-offset-2 rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB] dark:focus-visible:outline-[#3B82F6]">CGU</a>
      et notre
      <a href="/privacy" class="text-[#52525B] dark:text-[#A1A1AA] hover:text-[#111113] dark:hover:text-[#FAFAFA] underline underline-offset-2 rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB] dark:focus-visible:outline-[#3B82F6]">
        politique de confidentialité
      </a>.
    </p>
  </div>
</main>

<style>
  @media (prefers-reduced-motion: no-preference) {
    .fade-up {
      animation: fade-up 0.35s ease forwards;
    }
  }
  @keyframes fade-up {
    from { opacity: 0; transform: translateY(12px); }
    to { opacity: 1; transform: translateY(0); }
  }
</style>

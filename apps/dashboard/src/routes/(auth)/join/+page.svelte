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

<div class="fixed inset-0 pointer-events-none overflow-hidden">
  <div class="blob absolute -top-32 -left-32 w-96 h-96 bg-violet-600/15 rounded-full blur-3xl"></div>
  <div class="blob-delayed absolute -bottom-32 -right-32 w-96 h-96 bg-indigo-600/15 rounded-full blur-3xl"></div>
</div>

<main class="relative min-h-screen bg-slate-950 flex flex-col items-center justify-center px-4 py-10 sm:py-12 overflow-x-clip">
  <div class="relative w-full max-w-sm min-w-0 fade-up">
    <div class="flex flex-col items-center mb-8">
      <a href="https://plinkk.fr" class="flex flex-col items-center group">
        <img
          src="https://cdn.plinkk.fr/plinkk-image/logo.svg"
          alt="Plinkk"
          class="w-12 h-12 rounded-2xl mb-3 shadow-lg"
        />
        <span class="text-xl font-bold text-white tracking-tight">Plinkk</span>
      </a>
      <p class="text-slate-400 text-sm mt-1">Ton lien unique, partout.</p>
    </div>

    <div class="bg-slate-900/90 backdrop-blur border border-slate-800 rounded-2xl p-5 sm:p-6 shadow-xl">
      <h1 class="text-lg font-semibold text-white mb-1">Crée ton compte</h1>
      <p class="text-slate-400 text-sm mb-6">Entre ton email, on s'occupe du reste.</p>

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
            className="w-full {clientError ? 'border-rose-500!' : ''}"
          />
        </div>

        <Button type="submit" variant="primary" fullWidth {loading} iconRight={loading ? "" : "arrow-right"}>
          {loading ? "Envoi en cours…" : "Continuer"}
        </Button>
      </form>

      <div class="flex items-center gap-3 my-5">
        <div class="flex-1 border-t border-slate-800"></div>
        <span class="text-xs text-slate-500">ou</span>
        <div class="flex-1 border-t border-slate-800"></div>
      </div>

      {#if data.googleClientId}
        <div bind:this={googleBtnContainer} class="mb-4 w-full min-h-[44px] flex justify-center overflow-hidden"></div>
      {/if}

      <Button href="/login" variant="secondary" fullWidth>
        Se connecter avec un mot de passe
      </Button>
    </div>

    <p class="text-center text-xs text-slate-500 mt-5">
      En continuant, tu acceptes nos
      <a href="/terms" class="text-slate-400 hover:text-slate-300 underline underline-offset-2">CGU</a>
      et notre
      <a href="/privacy" class="text-slate-400 hover:text-slate-300 underline underline-offset-2">
        politique de confidentialité
      </a>.
    </p>
  </div>
</main>

<style>
  @keyframes fade-up {
    from { opacity: 0; transform: translateY(16px); }
    to { opacity: 1; transform: translateY(0); }
  }
  .fade-up {
    animation: fade-up 0.4s ease forwards;
  }
  @keyframes blob {
    0%, 100% { border-radius: 60% 40% 30% 70%/60% 30% 70% 40%; }
    50% { border-radius: 30% 60% 70% 40%/50% 60% 30% 60%; }
  }
  .blob {
    animation: blob 8s ease-in-out infinite;
  }
  .blob-delayed {
    animation: blob 8s ease-in-out infinite;
    animation-delay: 4s;
  }
</style>

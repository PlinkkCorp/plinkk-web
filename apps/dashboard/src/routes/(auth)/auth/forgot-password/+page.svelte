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

<main class="relative min-h-screen bg-[#F7F7F8] dark:bg-[#09090B] text-[#111113] dark:text-[#FAFAFA] flex items-center justify-center p-4 sm:p-6 overflow-x-clip">
  <div class="relative w-full max-w-md min-w-0">
    <a
      href="/login"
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
      Retour à la connexion
    </a>

    <div class="text-center mb-8">
      <div class="inline-flex items-center gap-3">
        <img
          src="https://cdn.plinkk.fr/plinkk-image/logo.svg"
          alt="Plinkk"
          class="h-11 w-11 rounded-lg border border-[#E4E4E7] dark:border-[#27272D] bg-[#FFFFFF] dark:bg-[#16161A] p-0.5 shadow-[0_1px_2px_rgba(17,17,19,0.04)]"
        />
        <span class="text-2xl font-bold tracking-[-0.025em] text-[#111113] dark:text-[#FAFAFA]">
          Plinkk
        </span>
      </div>
      <h1 class="mt-6 text-xl font-semibold text-[#111113] dark:text-[#FAFAFA] tracking-[-0.02em]">Mot de passe oublié ?</h1>
      <p class="mt-2 text-[#52525B] dark:text-[#A1A1AA] text-sm">
        Entrez votre e-mail pour recevoir un lien de réinitialisation.
      </p>
    </div>

    <div class="bg-[#FFFFFF] dark:bg-[#16161A] border border-[#E4E4E7] dark:border-[#27272D] rounded-lg shadow-[0_1px_2px_rgba(17,17,19,0.04)] p-5 sm:p-8">
      {#if isSuccess}
        <div class="text-center space-y-4">
          <div class="w-14 h-14 bg-[#F0FDF4] dark:bg-[#22C55E]/[0.12] border border-[#BBF7D0] dark:border-[#22C55E]/[0.28] rounded-lg flex items-center justify-center mx-auto text-[#15803D] dark:text-[#4ADE80]">
            <svg class="w-7 h-7" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <h2 class="text-lg font-semibold text-[#111113] dark:text-[#FAFAFA]">Lien envoyé !</h2>
          <p class="text-sm text-[#52525B] dark:text-[#A1A1AA]">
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

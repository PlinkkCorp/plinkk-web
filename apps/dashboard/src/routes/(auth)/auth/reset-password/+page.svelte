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

<main class="relative min-h-screen bg-[#F7F7F8] dark:bg-[#09090B] text-[#111113] dark:text-[#FAFAFA] flex items-center justify-center p-4 sm:p-6 overflow-x-clip">
  <div class="relative w-full max-w-md min-w-0">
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
      <h1 class="mt-6 text-xl font-semibold text-[#111113] dark:text-[#FAFAFA] tracking-[-0.02em]">Nouveau mot de passe</h1>
      <p class="mt-2 text-[#52525B] dark:text-[#A1A1AA] text-sm">Choisissez un mot de passe robuste.</p>
    </div>

    <div class="bg-[#FFFFFF] dark:bg-[#16161A] border border-[#E4E4E7] dark:border-[#27272D] rounded-lg shadow-[0_1px_2px_rgba(17,17,19,0.04)] p-5 sm:p-8">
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
          <label for="password" class="block text-sm font-medium text-[#52525B] dark:text-[#A1A1AA]">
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
              class="absolute inset-y-0 right-0 pr-4 flex items-center text-[#71717A] hover:text-[#111113] dark:hover:text-[#FAFAFA] transition-colors rounded-r-md focus-visible:outline-2 focus-visible:outline-[#2563EB] dark:focus-visible:outline-[#3B82F6]"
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

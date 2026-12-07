<script lang="ts">
  import { enhance } from "$app/forms";
  import { onMount } from "svelte";
  import { Button, Callout } from "@kotbo/ui";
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
      <h1 class="mt-6 text-xl font-semibold text-[#111113] dark:text-[#FAFAFA] tracking-[-0.02em]">Vérification 2FA</h1>
      <p class="mt-2 text-[#52525B] dark:text-[#A1A1AA] text-sm">
        Saisissez le code à 6 chiffres de votre application d'authentification.
      </p>
    </div>

    <div class="bg-[#FFFFFF] dark:bg-[#16161A] border border-[#E4E4E7] dark:border-[#27272D] rounded-lg shadow-[0_1px_2px_rgba(17,17,19,0.04)] p-5 sm:p-8">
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
          <div class="flex flex-wrap items-center justify-between gap-1">
            <label for="totp" class="block text-sm font-medium text-[#52525B] dark:text-[#A1A1AA]">
              Code d'authentification
            </label>
            <span class="text-xs text-[#71717A] tabular-nums">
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
            class="w-full bg-[#FFFFFF] dark:bg-[#111114] border {form?.error
              ? 'border-[#B91C1C] dark:border-[#F87171] ring-2 ring-[#B91C1C]/15 dark:ring-[#F87171]/20'
              : 'border-[#D4D4D8] dark:border-[#3F3F46] focus:border-[#2563EB] dark:focus:border-[#3B82F6] focus:ring-2 focus:ring-[#2563EB]/15 dark:focus:ring-[#3B82F6]/20'} outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB] dark:focus-visible:outline-[#3B82F6] px-4 py-3.5 sm:py-4 rounded-md text-[#111113] dark:text-[#FAFAFA] text-center text-xl sm:text-2xl font-semibold tabular-nums tracking-[0.25em] sm:tracking-[0.4em] placeholder-[#71717A]/50 transition-all"
          />
        </div>

        {#if form?.error}
          <Callout variant="danger">{form.error}</Callout>
        {/if}

        <div class="flex flex-col-reverse sm:flex-row gap-2 sm:gap-3 pt-1">
          <Button href="/login" variant="secondary" class="flex-1">
            Annuler
          </Button>
          <Button
            type="submit"
            variant="primary"
            class="flex-1"
            disabled={loading || totp.length !== 6}
            {loading}
          >
            {loading ? "Vérification..." : "Confirmer"}
          </Button>
        </div>
      </form>
    </div>
  </div>
</main>

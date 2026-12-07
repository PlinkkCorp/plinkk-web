<script lang="ts">
  import { enhance } from "$app/forms";
  import { onMount } from "svelte";
  import { Button, Callout, InlineFeedback } from "@kotbo/ui";
  import type { ActionData, PageData } from "./$types";

  let { data, form }: { data: PageData; form: ActionData } = $props();

  let digits = $state<string[]>(["", "", "", "", "", ""]);
  let inputRefs = $state<(HTMLInputElement | null)[]>([]);
  let formEl = $state<HTMLFormElement | null>(null);
  let loading = $state(false);
  let shakeError = $state(false);
  let countdown = $state(60);
  let resending = $state(false);
  let resentFlash = $state(false);

  let code = $derived(digits.join(""));
  let isComplete = $derived(code.length === 6 && /^\d{6}$/.test(code));
  let displayError = $derived(form?.error || data.error || null);

  $effect(() => {
    if (form?.error) {
      loading = false;
      shakeError = true;
      const timer = setTimeout(() => {
        shakeError = false;
      }, 500);
      return () => clearTimeout(timer);
    }
  });

  $effect(() => {
    if (form?.resent) {
      resending = false;
      resentFlash = true;
      countdown = 60;
      const timer = setTimeout(() => {
        resentFlash = false;
      }, 3000);
      return () => clearTimeout(timer);
    }
  });

  onMount(() => {
    inputRefs[0]?.focus();
    const interval = setInterval(() => {
      if (countdown > 0) {
        countdown -= 1;
      }
    }, 1000);
    return () => clearInterval(interval);
  });

  function handleInput(idx: number, e: Event) {
    const target = e.currentTarget as HTMLInputElement;
    const cleaned = target.value.replace(/\D/g, "").slice(-1);
    digits[idx] = cleaned;
    target.value = cleaned;

    if (cleaned && idx < 5) {
      inputRefs[idx + 1]?.focus();
    }

    if (idx === 5 && isComplete && !loading) {
      setTimeout(() => {
        formEl?.requestSubmit();
      }, 80);
    }
  }

  function handleKeydown(idx: number, e: KeyboardEvent) {
    if (e.key === "Backspace" && !digits[idx] && idx > 0) {
      digits[idx - 1] = "";
      inputRefs[idx - 1]?.focus();
    }
  }

  function handlePaste(e: ClipboardEvent) {
    e.preventDefault();
    const text = (e.clipboardData?.getData("text") || "").replace(/\D/g, "").slice(0, 6);
    if (!text) return;
    for (let i = 0; i < 6; i++) {
      digits[i] = text[i] ?? "";
    }
    const nextIdx = Math.min(text.length, 5);
    inputRefs[nextIdx]?.focus();
    if (text.length === 6 && !loading) {
      setTimeout(() => {
        formEl?.requestSubmit();
      }, 80);
    }
  }
</script>

<svelte:head>
  <title>Vérifie ton email — Plinkk</title>
</svelte:head>

<main class="relative min-h-screen bg-[#F7F7F8] dark:bg-[#09090B] text-[#111113] dark:text-[#FAFAFA] flex flex-col items-center justify-center px-4 py-10 sm:py-12 overflow-x-clip">
  <div class="relative w-full max-w-sm min-w-0 fade-up">
    <div class="flex flex-col items-center mb-8">
      <img
        src="https://cdn.plinkk.fr/plinkk-image/logo.svg"
        alt="Plinkk"
        class="w-11 h-11 rounded-lg border border-[#E4E4E7] dark:border-[#27272D] bg-[#FFFFFF] dark:bg-[#16161A] p-0.5 mb-3 shadow-[0_1px_2px_rgba(17,17,19,0.04)]"
      />
      <span class="text-xl font-bold text-[#111113] dark:text-[#FAFAFA] tracking-[-0.025em]">Plinkk</span>
    </div>

    <div class="bg-[#FFFFFF] dark:bg-[#16161A] border border-[#E4E4E7] dark:border-[#27272D] rounded-lg p-5 sm:p-6 shadow-[0_1px_2px_rgba(17,17,19,0.04)]">
      <div class="flex flex-col items-center mb-6">
        <div class="w-14 h-14 bg-[#EFF6FF] dark:bg-[#3B82F6]/[0.14] border border-[#BFDBFE] dark:border-[#3B82F6]/30 rounded-lg flex items-center justify-center mb-3">
          <svg class="w-7 h-7 text-[#2563EB] dark:text-[#60A5FA]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
          </svg>
        </div>
        <h1 class="text-lg font-semibold text-[#111113] dark:text-[#FAFAFA] tracking-[-0.02em] mb-1">Vérifie ton email</h1>
        <p class="text-[#52525B] dark:text-[#A1A1AA] text-sm text-center">
          On a envoyé un code à<br />
          <span class="text-[#1D4ED8] dark:text-[#60A5FA] font-medium break-all">{data.email}</span>
        </p>
      </div>

      {#if displayError}
        <Callout variant="danger" class="mb-5">{displayError}</Callout>
      {/if}

      <form
        bind:this={formEl}
        method="POST"
        action="?/verify"
        novalidate
        use:enhance={({ cancel }) => {
          if (!isComplete) {
            cancel();
            return;
          }
          loading = true;
          return async ({ update }) => {
            loading = false;
            await update();
          };
        }}
      >
        <input type="hidden" name="email" value={data.email} />
        <input type="hidden" name="code" value={code} />

        <div class="flex justify-center gap-1.5 sm:gap-2 mb-6">
          {#each digits as digit, i}
            <input
              bind:this={inputRefs[i]}
              type="text"
              inputmode="numeric"
              maxlength="1"
              pattern="[0-9]"
              value={digit}
              autocomplete={i === 0 ? "one-time-code" : "off"}
              aria-label={`Chiffre ${i + 1}`}
              oninput={(e) => handleInput(i, e)}
              onkeydown={(e) => handleKeydown(i, e)}
              onpaste={handlePaste}
              class="otp-digit flex-1 min-w-0 max-w-11 h-12 sm:h-14 text-center text-lg sm:text-xl font-bold tabular-nums text-[#111113] dark:text-[#FAFAFA] bg-[#FFFFFF] dark:bg-[#111114] border rounded-md outline-none transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB] dark:focus-visible:outline-[#3B82F6] {shakeError
                ? 'border-[#B91C1C] dark:border-[#F87171] ring-1 ring-[#B91C1C] dark:ring-[#F87171] animate-shake'
                : digit
                  ? 'border-[#2563EB] dark:border-[#3B82F6] bg-[#EFF6FF]/40 dark:bg-[#3B82F6]/[0.14]'
                  : 'border-[#D4D4D8] dark:border-[#3F3F46] focus:border-[#2563EB] dark:focus:border-[#3B82F6] focus:ring-2 focus:ring-[#2563EB]/15 dark:focus:ring-[#3B82F6]/20'}"
            />
          {/each}
        </div>

        <Button type="submit" variant="primary" fullWidth disabled={!isComplete || loading} {loading}>
          {loading ? "Vérification…" : "Vérifier"}
        </Button>
      </form>

      <form
        method="POST"
        action="?/resend"
        class="flex flex-wrap items-center justify-center gap-x-2 gap-y-1 mt-5 text-center"
        use:enhance={() => {
          resending = true;
          return async ({ update }) => {
            resending = false;
            await update();
          };
        }}
      >
        <input type="hidden" name="email" value={data.email} />
        <span class="text-[#71717A] text-sm">Tu n'as pas reçu le code ?</span>
        <button
          type="submit"
          disabled={countdown > 0 || resending}
          class="text-sm font-medium text-[#1D4ED8] dark:text-[#60A5FA] hover:text-[#1E40AF] dark:hover:text-[#93C5FD] disabled:text-[#71717A] disabled:cursor-not-allowed transition-colors rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB] dark:focus-visible:outline-[#3B82F6]"
        >
          {resending ? "Envoi…" : "Renvoyer"}
          {#if countdown > 0 && !resending}
            <span class="text-[#71717A] tabular-nums">({countdown}s)</span>
          {/if}
        </button>
      </form>

      {#if resentFlash}
        <div class="mt-3 flex justify-center">
          <InlineFeedback message="Email renvoyé !" />
        </div>
      {/if}

      <div class="mt-4 text-center">
        <a
          href="/join?email={encodeURIComponent(data.email)}"
          class="text-xs text-[#71717A] hover:text-[#111113] dark:hover:text-[#FAFAFA] transition-colors rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB] dark:focus-visible:outline-[#3B82F6]"
        >
          ← Changer d'email
        </a>
      </div>
    </div>
  </div>
</main>

<style>
  @media (prefers-reduced-motion: no-preference) {
    .fade-up {
      animation: fade-up 0.35s ease forwards;
    }
    .animate-shake {
      animation: shake 0.3s ease;
    }
  }
  @keyframes fade-up {
    from { opacity: 0; transform: translateY(12px); }
    to { opacity: 1; transform: translateY(0); }
  }
  @keyframes shake {
    0%, 100% { transform: translateX(0); }
    25% { transform: translateX(-4px); }
    75% { transform: translateX(4px); }
  }
</style>

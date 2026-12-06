<script lang="ts">
  import { enhance } from "$app/forms";
  import { onMount } from "svelte";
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

<div class="fixed inset-0 pointer-events-none overflow-hidden">
  <div class="blob absolute -top-32 -left-32 w-96 h-96 bg-violet-600/15 rounded-full blur-3xl"></div>
  <div class="blob-delayed absolute -bottom-32 -right-32 w-96 h-96 bg-indigo-600/15 rounded-full blur-3xl"></div>
</div>

<main class="relative min-h-screen bg-slate-950 flex flex-col items-center justify-center px-4 py-10 sm:py-12">
  <div class="relative w-full max-w-sm fade-up">
    <div class="flex flex-col items-center mb-8">
      <img
        src="https://cdn.plinkk.fr/plinkk-image/logo.svg"
        alt="Plinkk"
        class="w-12 h-12 rounded-2xl mb-3 shadow-lg"
      />
      <span class="text-xl font-bold text-white tracking-tight">Plinkk</span>
    </div>

    <div class="bg-slate-900/90 backdrop-blur border border-slate-800 rounded-2xl p-6 shadow-xl">
      <div class="flex flex-col items-center mb-6">
        <div class="w-14 h-14 bg-violet-500/10 rounded-2xl flex items-center justify-center mb-3">
          <svg class="w-7 h-7 text-violet-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
          </svg>
        </div>
        <h1 class="text-lg font-semibold text-white mb-1">Vérifie ton email</h1>
        <p class="text-slate-400 text-sm text-center">
          On a envoyé un code à<br />
          <span class="text-violet-400 font-medium break-all">{data.email}</span>
        </p>
      </div>

      {#if displayError}
        <div class="bg-rose-500/10 border border-rose-500/20 text-rose-400 text-sm rounded-xl px-4 py-3 mb-5 flex items-start gap-2">
          <svg class="w-4 h-4 mt-0.5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <span>{displayError}</span>
        </div>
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

        <div class="flex justify-center gap-2 mb-6">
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
              class="otp-digit w-11 h-14 text-center text-xl font-bold text-white bg-slate-800 border rounded-xl outline-none transition-all {shakeError
                ? 'border-rose-500 ring-1 ring-rose-500 animate-shake'
                : digit
                  ? 'border-violet-600'
                  : 'border-slate-700 focus:border-violet-500 focus:ring-1 focus:ring-violet-500'}"
            />
          {/each}
        </div>

        <button
          type="submit"
          disabled={!isComplete || loading}
          class="w-full bg-violet-600 hover:bg-violet-500 disabled:bg-slate-800 disabled:text-slate-500 disabled:cursor-not-allowed text-white font-semibold rounded-xl py-3 text-sm transition-all duration-150 flex items-center justify-center gap-2"
        >
          <span>{loading ? "Vérification…" : "Vérifier"}</span>
          {#if loading}
            <svg class="w-4 h-4 animate-spin" viewBox="0 0 24 24" fill="none">
              <circle class="opacity-25" cx="12" cy="12" r="10" stroke="white" stroke-width="4" />
              <path class="opacity-75" fill="white" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
            </svg>
          {/if}
        </button>
      </form>

      <form
        method="POST"
        action="?/resend"
        class="flex items-center justify-center gap-2 mt-5"
        use:enhance={() => {
          resending = true;
          return async ({ update }) => {
            resending = false;
            await update();
          };
        }}
      >
        <input type="hidden" name="email" value={data.email} />
        <span class="text-slate-500 text-sm">Tu n'as pas reçu le code ?</span>
        <button
          type="submit"
          disabled={countdown > 0 || resending}
          class="text-sm font-medium text-violet-400 hover:text-violet-300 disabled:text-slate-600 disabled:cursor-not-allowed transition-colors"
        >
          {resending ? "Envoi…" : "Renvoyer"}
          {#if countdown > 0 && !resending}
            <span class="text-slate-600">({countdown}s)</span>
          {/if}
        </button>
      </form>

      {#if resentFlash}
        <p class="text-emerald-400 text-xs text-center mt-3">✓ Email renvoyé !</p>
      {/if}

      <div class="mt-4 text-center">
        <a
          href="/join?email={encodeURIComponent(data.email)}"
          class="text-xs text-slate-500 hover:text-slate-400 transition-colors"
        >
          ← Changer d'email
        </a>
      </div>
    </div>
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
  @keyframes shake {
    0%, 100% { transform: translateX(0); }
    25% { transform: translateX(-4px); }
    75% { transform: translateX(4px); }
  }
  .animate-shake {
    animation: shake 0.3s ease;
  }
</style>

<script lang="ts">
  import { Button } from "@kotbo/ui";
  import type { PageData } from "./$types";

  let { data }: { data: PageData } = $props();
</script>

<svelte:head>
  <title>Email vérifié — Plinkk</title>
</svelte:head>

<main class="relative min-h-screen bg-[#F7F7F8] dark:bg-[#09090B] text-[#111113] dark:text-[#FAFAFA] flex items-center justify-center p-4 sm:p-6 overflow-x-clip">
  <div class="relative max-w-md w-full min-w-0 bg-[#FFFFFF] dark:bg-[#16161A] border border-[#E4E4E7] dark:border-[#27272D] rounded-lg p-6 sm:p-8 shadow-[0_1px_2px_rgba(17,17,19,0.04)] text-center space-y-6 animate-pop-in">
    <div class="flex justify-center">
      <div class="w-16 h-16 rounded-lg bg-[#F0FDF4] dark:bg-[#22C55E]/[0.12] border border-[#BBF7D0] dark:border-[#22C55E]/[0.28] flex items-center justify-center text-[#15803D] dark:text-[#4ADE80]">
        <svg
          xmlns="http://www.w3.org/2000/svg"
          width="32"
          height="32"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2.5"
          stroke-linecap="round"
          stroke-linejoin="round"
        >
          <polyline points="20 6 9 17 4 12" />
        </svg>
      </div>
    </div>

    <div class="space-y-2">
      <h1 class="text-2xl sm:text-3xl font-bold tracking-[-0.025em] text-[#111113] dark:text-[#FAFAFA]">Email vérifié !</h1>
      <p class="text-[#52525B] dark:text-[#A1A1AA] text-sm leading-relaxed">
        Votre adresse email est vérifiée. Fermez cette page ou accédez à votre compte.
      </p>
    </div>

    <div class="flex flex-col gap-3 pt-2">
      <Button href="/" variant="primary" fullWidth>
        Accéder au Dashboard
      </Button>
      <Button href={data.frontendUrl} variant="secondary" fullWidth>
        Retour à l'accueil
      </Button>
    </div>

    <p class="text-xs text-[#71717A] pt-2">
      Merci d'utiliser Plinkk pour vos liens personnalisés.
    </p>
  </div>
</main>

<style>
  @media (prefers-reduced-motion: no-preference) {
    .animate-pop-in {
      animation: pop-in 0.35s cubic-bezier(0.16, 1, 0.3, 1) forwards;
    }
  }
  @keyframes pop-in {
    from { opacity: 0; transform: scale(0.96); }
    to { opacity: 1; transform: scale(1); }
  }
</style>

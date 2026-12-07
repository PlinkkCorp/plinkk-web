<script lang="ts">
	import { onMount } from 'svelte';
	import { browser } from '$app/environment';

	export let user: any;
	export let plinkkUrl: string = '';

	let showModal = false;
	let step = 0;
	const TOTAL_STEPS = 2;

	onMount(() => {
		if (browser) {
			const ONBOARD_KEY = 'plinkk_onboarding_done';
			const createdAt = user?.createdAt;

			if (createdAt && !localStorage.getItem(ONBOARD_KEY)) {
				const created = new Date(createdAt);
				const diffMs = Date.now() - created.getTime();
				
				// Show onboarding if account is less than 10 minutes old
				if (diffMs < 10 * 60 * 1000) {
					setTimeout(() => { showModal = true; }, 400);
				}
			}
		}
	});

	function nextStep() {
		if (step < TOTAL_STEPS - 1) step++;
	}

	function prevStep() {
		if (step > 0) step--;
	}

	function close() {
		if (browser) {
			localStorage.setItem('plinkk_onboarding_done', '1');
		}
		showModal = false;
	}

	async function copyLink(text: string, event: MouseEvent) {
		const btn = event.currentTarget as HTMLButtonElement;
		const span = btn.querySelector('.onboard-copy-text');
		if (!span) return;
		
		const originalText = span.textContent;
		await navigator.clipboard.writeText(text);
		span.textContent = '✓ Copié !';
		setTimeout(() => { span.textContent = originalText; }, 2000);
	}
</script>

{#if showModal}
	<div class="fixed inset-0 z-[100] overflow-y-auto">
		<button type="button" aria-label="Fermer" class="fixed inset-0 bg-[#111113]/40 dark:bg-black/70 backdrop-blur-sm cursor-default" onclick={close}></button>
		<div class="relative min-h-dvh flex items-center justify-center p-4">
			<div class="w-full max-w-md">
				<div class="bg-[#FFFFFF] dark:bg-[#16161A] rounded-lg border border-[#E4E4E7] dark:border-[#27272D] shadow-2xl shadow-black/15 dark:shadow-black/60 overflow-hidden animate-onboard-fade-up">
					<!-- Step dots -->
					<div class="flex items-center justify-center gap-2 pt-7 pb-1">
						{#each Array(TOTAL_STEPS) as _, i}
							<div class="onboard-dot h-1.5 rounded-full transition-all duration-300 {i <= step ? 'bg-[#2563EB] dark:bg-[#3B82F6]' : 'bg-[#E4E4E7] dark:bg-[#27272D]'} {i === step ? 'w-5' : 'w-2'}"></div>
						{/each}
					</div>

					<!-- Step 1 : Bienvenue -->
					{#if step === 0}
						<div class="onboard-step px-5 sm:px-8 py-6 sm:py-8 text-center">
							<div class="rounded-md bg-[#EFF6FF] dark:bg-[#3B82F6]/14 border border-[#BFDBFE] dark:border-[#3B82F6]/30 text-[#2563EB] dark:text-[#60A5FA] flex items-center justify-center mx-auto mb-5" style="width:68px;height:68px;">
								<svg class="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8">
									<path stroke-linecap="round" stroke-linejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12c0 1.268-.63 2.39-1.593 3.068a3.745 3.745 0 01-1.043 3.296 3.745 3.745 0 01-3.296 1.043A3.745 3.745 0 0112 21c-1.268 0-2.39-.63-3.068-1.593a3.746 3.746 0 01-3.296-1.043 3.745 3.745 0 01-1.043-3.296A3.745 3.745 0 013 12c0-1.268.63-2.39 1.593-3.068a3.745 3.745 0 011.043-3.296 3.746 3.746 0 013.296-1.043A3.746 3.746 0 0112 3c1.268 0 2.39.63 3.068 1.593a3.746 3.746 0 013.296 1.043 3.746 3.746 0 011.043 3.296A3.745 3.745 0 0121 12z"/>
								</svg>
							</div>
							<h2 class="font-['Plus_Jakarta_Sans','Inter',sans-serif] text-2xl font-bold tracking-tight text-[#111113] dark:text-[#FAFAFA] mb-2">Ton Plinkk est prêt ! 🎉</h2>
							<p class="text-[#52525B] dark:text-[#A1A1AA] text-sm leading-relaxed mb-5">Ta page de liens est en ligne.</p>
							<button onclick={(e) => copyLink(plinkkUrl, e)} class="group inline-flex items-center gap-2 px-4 py-2.5 rounded-md bg-[#F7F7F8] dark:bg-[#111114] hover:bg-[#EFF6FF] dark:hover:bg-[#3B82F6]/14 border border-[#E4E4E7] dark:border-[#27272D] hover:border-[#BFDBFE] dark:hover:border-[#3B82F6]/30 text-[#1D4ED8] dark:text-[#60A5FA] text-sm font-medium transition-colors max-w-full">
								<svg class="w-3.5 h-3.5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
									<path stroke-linecap="round" stroke-linejoin="round" d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1"/>
								</svg>
								<span class="truncate onboard-copy-text">{plinkkUrl}</span>
								<svg class="w-3.5 h-3.5 shrink-0 text-[#71717A] group-hover:text-[#1D4ED8] dark:group-hover:text-[#60A5FA] transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
									<rect width="14" height="14" x="8" y="8" rx="2" ry="2"></rect>
									<path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"></path>
								</svg>
							</button>
						</div>
					{/if}

					<!-- Step 2 : Partage -->
					{#if step === 1}
						<div class="onboard-step px-5 sm:px-8 py-6 sm:py-8 text-center">
							<div class="rounded-md bg-[#F0FDF4] dark:bg-[#22C55E]/12 border border-[#BBF7D0] dark:border-[#22C55E]/28 text-[#15803D] dark:text-[#4ADE80] flex items-center justify-center mx-auto mb-5" style="width:68px;height:68px;">
								<svg class="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8">
									<path stroke-linecap="round" stroke-linejoin="round" d="M7.217 10.907a2.25 2.25 0 100 2.186m0-2.186c.18.324.283.696.283 1.093s-.103.77-.283 1.093m0-2.186l9.566-5.314m-9.566 7.5l9.566 5.314m0 0a2.25 2.25 0 103.935 2.186 2.25 2.25 0 00-3.935-2.186zm0-12.814a2.25 2.25 0 103.933-2.185 2.25 2.25 0 00-3.933 2.185z"/>
								</svg>
							</div>
							<h2 class="font-['Plus_Jakarta_Sans','Inter',sans-serif] text-2xl font-bold tracking-tight text-[#111113] dark:text-[#FAFAFA] mb-2">Partage ton lien</h2>
							<p class="text-[#52525B] dark:text-[#A1A1AA] text-sm leading-relaxed mb-5">Ajoute ton lien Plinkk dans ta bio Instagram, TikTok ou X pour regrouper tes liens.</p>
							<button onclick={(e) => copyLink(plinkkUrl, e)} class="inline-flex items-center gap-2 px-5 py-2.5 rounded-md bg-[#F0FDF4] dark:bg-[#22C55E]/12 hover:bg-[#DCFCE7] dark:hover:bg-[#22C55E]/20 border border-[#BBF7D0] dark:border-[#22C55E]/28 text-[#15803D] dark:text-[#4ADE80] text-sm font-medium transition-colors">
								<svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
									<rect width="14" height="14" x="8" y="8" rx="2" ry="2"></rect>
									<path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"></path>
								</svg>
								<span class="onboard-copy-text">Copier mon lien</span>
							</button>
						</div>
					{/if}

					<!-- Navigation -->
					<div class="px-5 sm:px-8 pb-6 sm:pb-7">
						<div class="flex items-center justify-center mb-5">
							<a href="/premium" onclick={close} class="inline-flex items-center gap-1.5 text-xs text-[#71717A] hover:text-[#B45309] dark:hover:text-[#FBBF24] transition-colors group">
								<svg class="w-3.5 h-3.5 text-[#B45309] dark:text-[#FBBF24]" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
									<path stroke-linecap="round" stroke-linejoin="round" d="M11.48 3.499a.562.562 0 011.04 0l2.125 5.111a.563.563 0 00.475.345l5.518.442c.499.04.701.663.321.988l-4.204 3.602a.563.563 0 00-.182.557l1.285 5.385a.562.562 0 01-.84.61l-4.725-2.885a.563.563 0 00-.586 0L6.982 20.54a.562.562 0 01-.84-.61l1.285-5.386a.562.562 0 00-.182-.557l-4.204-3.602a.563.563 0 01.321-.988l5.518-.442a.563.563 0 00.475-.345L11.48 3.5z"/>
								</svg>
								<span>Passer à Premium</span>
								<svg class="w-3 h-3 group-hover:translate-x-0.5 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
									<path stroke-linecap="round" stroke-linejoin="round" d="M9 5l7 7-7 7"/>
								</svg>
							</a>
						</div>
						<div class="flex flex-wrap items-center justify-between gap-3">
							<button onclick={close} class="text-sm text-[#71717A] hover:text-[#111113] dark:hover:text-[#FAFAFA] font-medium transition-colors">
								{step === TOTAL_STEPS - 1 ? 'Fermer' : 'Passer'}
							</button>
							<div class="flex items-center gap-2">
								{#if step > 0}
									<button onclick={prevStep} class="px-4 py-2 rounded-md bg-[#FFFFFF] dark:bg-[#16161A] hover:bg-[#F7F7F8] dark:hover:bg-[#202026] text-sm font-medium text-[#111113] dark:text-[#FAFAFA] transition-colors border border-[#D4D4D8] dark:border-[#3F3F46]">
										← Retour
									</button>
								{/if}
								{#if step < TOTAL_STEPS - 1}
									<button onclick={nextStep} class="px-5 py-2 rounded-md bg-[#111113] hover:bg-[#27272A] text-sm font-semibold text-[#FFFFFF] dark:bg-[#FAFAFA] dark:hover:bg-[#E4E4E7] dark:text-[#09090B] transition-colors">
										Suivant →
									</button>
								{:else}
									<a href="/edit" onclick={close} class="px-5 py-2 rounded-md bg-[#111113] hover:bg-[#27272A] text-sm font-semibold text-[#FFFFFF] dark:bg-[#FAFAFA] dark:hover:bg-[#E4E4E7] dark:text-[#09090B] transition-colors inline-flex items-center gap-1.5">
										Personnaliser →
									</a>
								{/if}
							</div>
						</div>
					</div>
				</div>
			</div>
		</div>
	</div>
{/if}

<style>
	@media (prefers-reduced-motion: no-preference) {
		@keyframes onboardFadeUp {
			from { opacity: 0; transform: translateY(18px) scale(0.98); }
			to   { opacity: 1; transform: translateY(0) scale(1); }
		}
		.animate-onboard-fade-up {
			animation: onboardFadeUp 0.35s cubic-bezier(0.16, 1, 0.3, 1) forwards;
		}
	}
</style>

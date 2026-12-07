<script lang="ts">
	import { Button, Callout } from '@kotbo/ui';
	import Head from '$lib/components/Head.svelte';
	import type { PageData } from './$types';

	export let data: PageData;

	let pclUsageVisible = false;
	const nf = new Intl.NumberFormat('fr-FR');

	function format(num: number | undefined) {
		return num !== undefined ? nf.format(num) : '—';
	}
</script>

<Head
	title="À propos"
	description="Plinkk : projet open source pour créer et personnaliser des pages de liens rapides."
	canonical="https://plinkk.fr/about"
/>

<div class="min-h-screen bg-[#FFFFFF] dark:bg-[#09090B] text-[#111113] dark:text-[#FAFAFA]">
	<div class="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16 sm:py-24">
		<!-- Hero Section -->
		<header class="mx-auto max-w-3xl text-center">
			<p class="text-sm font-semibold text-[#1D4ED8] dark:text-[#60A5FA] mb-3">À propos de Plinkk</p>
			<h1 class="text-4xl font-extrabold tracking-[-0.03em] leading-[1.08] text-[#111113] dark:text-[#FAFAFA] sm:text-5xl lg:text-6xl">
				L'alternative open-source
				<span class="text-[#2563EB] dark:text-[#3B82F6] block sm:inline">à Linktree.</span>
			</h1>
			<p class="mt-6 text-base sm:text-lg leading-relaxed text-[#52525B] dark:text-[#A1A1AA] max-w-2xl mx-auto">
				Une page de liens rapide, sobre et respectueuse de vos données — conçue et maintenue en toute transparence.
			</p>

			<div class="mt-8 sm:mt-10 flex flex-col items-center justify-center gap-8">
				<div class="flex items-center gap-3 sm:gap-4 flex-wrap justify-center">
					<a
						href="https://github.com/PlinkkCorp/plinkk"
						target="_blank"
						rel="noopener noreferrer"
						class="rounded-md bg-[#111113] dark:bg-[#FAFAFA] px-5 py-2.5 text-sm font-semibold text-[#FFFFFF] dark:text-[#09090B] transition-colors hover:bg-[#27272A] dark:hover:bg-[#E4E4E7]"
					>
						Star sur GitHub
					</a>
					<a
						href="https://github.com/PlinkkCorp/plinkk-web"
						target="_blank"
						rel="noopener noreferrer"
						class="rounded-md border border-[#D4D4D8] dark:border-[#3F3F46] bg-[#FFFFFF] dark:bg-[#16161A] px-5 py-2.5 text-sm font-medium text-[#111113] dark:text-[#FAFAFA] transition-colors hover:bg-[#F7F7F8] dark:hover:bg-[#202026]"
					>
						Repo Backend
					</a>
					<a
						href="/docs"
						class="px-3 py-2 text-sm font-semibold text-[#1D4ED8] dark:text-[#60A5FA] hover:text-[#111113] dark:hover:text-[#FAFAFA] transition-colors"
					>
						Documentation <span aria-hidden="true">→</span>
					</a>
				</div>

				<!-- GitHub Repo Stats Cards -->
				<div class="grid grid-cols-1 sm:grid-cols-2 gap-4 w-full max-w-xl text-left">
					<a
						href="https://github.com/PlinkkCorp/plinkk"
						target="_blank"
						rel="noopener noreferrer"
						class="rounded-lg bg-[#FFFFFF] dark:bg-[#16161A] p-5 border border-[#E4E4E7] dark:border-[#27272D] shadow-[0_1px_2px_rgba(17,17,19,0.04)] hover:border-[#D4D4D8] dark:hover:border-[#3F3F46] hover:bg-[#F7F7F8] dark:hover:bg-[#202026] transition-colors group"
					>
						<div class="flex items-center justify-between gap-2">
							<span class="font-semibold text-[#111113] dark:text-[#FAFAFA] group-hover:text-[#1D4ED8] dark:group-hover:text-[#60A5FA] transition-colors">Plinkk</span>
							<span class="text-xs text-[#71717A]">PlinkkCorp/plinkk</span>
						</div>
						<div class="mt-3 text-xs font-medium tabular-nums text-[#52525B] dark:text-[#A1A1AA] flex items-center gap-5">
							<span class="inline-flex items-center gap-1.5">
								<svg class="h-3.5 w-3.5 text-[#B45309] dark:text-[#FBBF24]" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" aria-hidden="true">
									<path stroke-linecap="round" stroke-linejoin="round" d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
								</svg>
								{format(data.repoStats['PlinkkCorp/plinkk']?.stars)}
							</span>
							<span class="inline-flex items-center gap-1.5">
								<svg class="h-3.5 w-3.5 text-[#71717A]" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" aria-hidden="true">
									<path stroke-linecap="round" stroke-linejoin="round" d="M6 3v12m0 0a3 3 0 103 3m-3-3a3 3 0 013 3m9-15v6a3 3 0 01-3 3H9" />
								</svg>
								{format(data.repoStats['PlinkkCorp/plinkk']?.forks)}
							</span>
						</div>
					</a>

					<a
						href="https://github.com/PlinkkCorp/plinkk-web"
						target="_blank"
						rel="noopener noreferrer"
						class="rounded-lg bg-[#FFFFFF] dark:bg-[#16161A] p-5 border border-[#E4E4E7] dark:border-[#27272D] shadow-[0_1px_2px_rgba(17,17,19,0.04)] hover:border-[#D4D4D8] dark:hover:border-[#3F3F46] hover:bg-[#F7F7F8] dark:hover:bg-[#202026] transition-colors group"
					>
						<div class="flex items-center justify-between gap-2">
							<span class="font-semibold text-[#111113] dark:text-[#FAFAFA] group-hover:text-[#1D4ED8] dark:group-hover:text-[#60A5FA] transition-colors">Plinkk Backend</span>
							<span class="text-xs text-[#71717A]">PlinkkCorp/plinkk-web</span>
						</div>
						<div class="mt-3 text-xs font-medium tabular-nums text-[#52525B] dark:text-[#A1A1AA] flex items-center gap-5">
							<span class="inline-flex items-center gap-1.5">
								<svg class="h-3.5 w-3.5 text-[#B45309] dark:text-[#FBBF24]" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" aria-hidden="true">
									<path stroke-linecap="round" stroke-linejoin="round" d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
								</svg>
								{format(data.repoStats['PlinkkCorp/plinkk-web']?.stars)}
							</span>
							<span class="inline-flex items-center gap-1.5">
								<svg class="h-3.5 w-3.5 text-[#71717A]" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" aria-hidden="true">
									<path stroke-linecap="round" stroke-linejoin="round" d="M6 3v12m0 0a3 3 0 103 3m-3-3a3 3 0 013 3m9-15v6a3 3 0 01-3 3H9" />
								</svg>
								{format(data.repoStats['PlinkkCorp/plinkk-web']?.forks)}
							</span>
						</div>
					</a>
				</div>
			</div>
		</header>

		<!-- Principles & Open Source PCL Section -->
		<section class="mt-16 sm:mt-24 pt-12 border-t border-[#ECECEF] dark:border-[#1F1F24]">
			<dl class="grid grid-cols-1 gap-5 lg:grid-cols-3">
				<div class="flex flex-col bg-[#FFFFFF] dark:bg-[#16161A] rounded-lg p-7 border border-[#E4E4E7] dark:border-[#27272D] shadow-[0_1px_2px_rgba(17,17,19,0.04)]">
					<dt class="flex items-center justify-between gap-3">
						<span class="text-base font-bold text-[#111113] dark:text-[#FAFAFA]">Open Source</span>
						<span class="rounded-md bg-[#EFF6FF] dark:bg-[#3B82F6]/14 border border-[#BFDBFE] dark:border-[#3B82F6]/30 px-2 py-0.5 text-xs font-medium text-[#1D4ED8] dark:text-[#60A5FA]">PCL</span>
					</dt>
					<dd class="mt-4 flex flex-auto flex-col text-sm leading-relaxed text-[#52525B] dark:text-[#A1A1AA]">
						<p class="flex-auto">
							Le code de <strong class="text-[#111113] dark:text-[#FAFAFA] font-semibold">Plinkk Backend</strong> est open source sous licence <strong class="text-[#111113] dark:text-[#FAFAFA] font-semibold">PCL</strong>.
						</p>
						<div class="mt-4">
							<Button
								variant="secondary"
								size="sm"
								onclick={() => (pclUsageVisible = !pclUsageVisible)}
							>
								Voir les usages autorisés
								<span class="inline-block ml-1 transition-transform duration-200" style:transform={pclUsageVisible ? 'rotate(180deg)' : ''}>▼</span>
							</Button>
						</div>
						{#if pclUsageVisible}
							<Callout variant="info" class="mt-4">
								<strong>Usages autorisés :</strong> consultation, apprentissage, contribution, usage privé.<br />
								<strong>Interdit :</strong> tout usage commercial ou auto-hébergement sans accord écrit.
							</Callout>
						{/if}
					</dd>
				</div>

				<div class="flex flex-col bg-[#FFFFFF] dark:bg-[#16161A] rounded-lg p-7 border border-[#E4E4E7] dark:border-[#27272D] shadow-[0_1px_2px_rgba(17,17,19,0.04)]">
					<dt class="text-base font-bold text-[#111113] dark:text-[#FAFAFA]">Performance d'abord</dt>
					<dd class="mt-4 text-sm leading-relaxed text-[#52525B] dark:text-[#A1A1AA]">
						Chaque page est conçue pour s'afficher instantanément sur mobile comme sur ordinateur, sans scripts publicitaires superflus.
					</dd>
				</div>

				<div class="flex flex-col bg-[#FFFFFF] dark:bg-[#16161A] rounded-lg p-7 border border-[#E4E4E7] dark:border-[#27272D] shadow-[0_1px_2px_rgba(17,17,19,0.04)]">
					<dt class="text-base font-bold text-[#111113] dark:text-[#FAFAFA]">Indépendant & Français</dt>
					<dd class="mt-4 text-sm leading-relaxed text-[#52525B] dark:text-[#A1A1AA]">
						Développé par une petite équipe passionnée, à l'écoute des créateurs sur Discord et GitHub pour faire évoluer la plateforme.
					</dd>
				</div>
			</dl>
		</section>

		<!-- Team Section -->
		<section class="mt-20 sm:mt-28 pt-12 border-t border-[#ECECEF] dark:border-[#1F1F24]">
			<div class="mb-10">
				<p class="text-sm font-semibold text-[#1D4ED8] dark:text-[#60A5FA]">Contributeurs principaux</p>
				<h2 class="mt-1.5 text-2xl sm:text-3xl font-bold tracking-[-0.025em] text-[#111113] dark:text-[#FAFAFA] lg:text-4xl">L'équipe</h2>
			</div>
			<div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
				<a
					href="https://github.com/Klaynight-dev"
					target="_blank"
					rel="noopener noreferrer"
					class="group block rounded-lg overflow-hidden border border-[#E4E4E7] dark:border-[#27272D] shadow-[0_1px_2px_rgba(17,17,19,0.04)] hover:border-[#D4D4D8] dark:hover:border-[#3F3F46] transition-colors bg-[#FFFFFF] dark:bg-[#16161A]"
				>
					<div class="relative aspect-[3/2] w-full overflow-hidden bg-[#F7F7F8] dark:bg-[#111114]">
						<img
							class="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
							src="https://github.com/Klaynight-dev.png?size=400"
							alt="Klaynight-dev"
						/>
					</div>
					<div class="p-5">
						<h3 class="text-base font-bold text-[#111113] dark:text-[#FAFAFA] group-hover:text-[#1D4ED8] dark:group-hover:text-[#60A5FA] transition-colors">Klaynight-dev</h3>
						<p class="text-sm text-[#52525B] dark:text-[#A1A1AA] mt-0.5">Lead Developer & UI/UX</p>
					</div>
				</a>

				<a
					href="https://github.com/Marvideo2009"
					target="_blank"
					rel="noopener noreferrer"
					class="group block rounded-lg overflow-hidden border border-[#E4E4E7] dark:border-[#27272D] shadow-[0_1px_2px_rgba(17,17,19,0.04)] hover:border-[#D4D4D8] dark:hover:border-[#3F3F46] transition-colors bg-[#FFFFFF] dark:bg-[#16161A]"
				>
					<div class="relative aspect-[3/2] w-full overflow-hidden bg-[#F7F7F8] dark:bg-[#111114]">
						<img
							class="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
							src="https://github.com/Marvideo2009.png?size=400"
							alt="Marvideo2009"
						/>
					</div>
					<div class="p-5">
						<h3 class="text-base font-bold text-[#111113] dark:text-[#FAFAFA] group-hover:text-[#1D4ED8] dark:group-hover:text-[#60A5FA] transition-colors">Marvideo2009</h3>
						<p class="text-sm text-[#52525B] dark:text-[#A1A1AA] mt-0.5">Backend & DevOps</p>
					</div>
				</a>
			</div>
		</section>
	</div>
</div>

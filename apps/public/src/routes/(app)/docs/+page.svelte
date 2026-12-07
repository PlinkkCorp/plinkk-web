<script lang="ts">
	import Head from '$lib/components/Head.svelte';
	import { env } from '$env/dynamic/public';

	const dashboardUrl = env.PUBLIC_DASHBOARD_URL || 'https://dash.plinkk.fr';
</script>

<Head
	title="Documentation - Plinkk"
	description="Guides de démarrage, tutoriels, API et thèmes personnalisés pour Plinkk."
/>

<section class="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-16 sm:py-24 lg:py-32">
	<div class="bg-[#FFFFFF] dark:bg-[#16161A] rounded-lg border border-[#E4E4E7] dark:border-[#27272D] shadow-[0_1px_2px_rgba(17,17,19,0.04)] px-6 sm:px-12 py-14 sm:py-16 text-center">
		<div class="mx-auto mb-6 flex h-14 w-14 items-center justify-center rounded-lg bg-[#EFF6FF] dark:bg-[#3B82F6]/14 text-[#1D4ED8] dark:text-[#60A5FA] border border-[#BFDBFE] dark:border-[#3B82F6]/30">
			<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
				<path d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
			</svg>
		</div>
		<p class="text-sm font-semibold text-[#1D4ED8] dark:text-[#60A5FA] mb-2">Aide & Guides</p>
		<h1 class="text-2xl sm:text-4xl font-extrabold text-[#111113] dark:text-[#FAFAFA] mb-4 tracking-[-0.025em]">
			Documentation en construction
		</h1>
		<p class="text-base sm:text-lg text-[#52525B] dark:text-[#A1A1AA] max-w-xl mx-auto leading-relaxed mb-8 sm:mb-10">
			Nous rédigeons les guides de démarrage, tutoriels et références API de Plinkk.
		</p>
		<div class="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3">
			<a
				href="/"
				class="px-6 py-3 rounded-md border border-[#D4D4D8] dark:border-[#3F3F46] bg-[#FFFFFF] dark:bg-[#16161A] text-sm font-medium text-[#111113] dark:text-[#FAFAFA] hover:bg-[#F7F7F8] dark:hover:bg-[#202026] transition-colors"
			>
				Retour à l'accueil
			</a>
			<a
				href="{dashboardUrl}/login#signup"
				class="px-6 py-3 rounded-md bg-[#111113] dark:bg-[#FAFAFA] hover:bg-[#27272A] dark:hover:bg-[#E4E4E7] text-sm font-semibold text-[#FFFFFF] dark:text-[#09090B] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB]"
			>
				Créer mon profil
			</a>
		</div>
	</div>
</section>

<script lang="ts">
	import Head from '$lib/components/Head.svelte';

	export let title: string;
	export let description: string;
	export let lastUpdated: string;
	export let activePage: string;

	const legalLinks = [
		{ id: 'terms', href: '/terms', label: "Conditions d'utilisation" },
		{ id: 'cgv', href: '/cgv', label: 'Conditions de vente' },
		{ id: 'privacy', href: '/privacy', label: 'Confidentialité' },
		{ id: 'cookies', href: '/cookies', label: 'Cookies' },
		{ id: 'legal', href: '/legal', label: 'Mentions légales' }
	];
</script>

<Head {title} {description} />

<main class="min-h-screen bg-[#FFFFFF] dark:bg-[#09090B] text-[#111113] dark:text-[#FAFAFA]">
	<div class="mx-auto max-w-4xl px-4 sm:px-6 py-16 sm:py-24">
		<header class="mb-10 sm:mb-12 border-b border-[#ECECEF] dark:border-[#1F1F24] pb-8">
			<p class="text-sm font-medium text-[#1D4ED8] dark:text-[#60A5FA] mb-2">Documentation légale</p>
			<h1 class="text-3xl font-bold tracking-[-0.025em] text-[#111113] dark:text-[#FAFAFA] sm:text-5xl">{title}</h1>
			<p class="mt-4 text-sm text-[#71717A]">
				Dernière mise à jour : <span class="font-medium text-[#111113] dark:text-[#FAFAFA]">{lastUpdated}</span>
			</p>
		</header>

		<div class="rounded-lg bg-[#FFFFFF] dark:bg-[#16161A] border border-[#E4E4E7] dark:border-[#27272D] shadow-[0_1px_2px_rgba(17,17,19,0.04)] p-6 sm:p-10 md:p-12">
			<nav class="flex flex-wrap gap-2 mb-8 sm:mb-10 border-b border-[#ECECEF] dark:border-[#1F1F24] pb-6" aria-label="Pages légales">
				{#each legalLinks as link (link.id)}
					<a
						href={link.href}
						aria-current={activePage === link.id ? 'page' : undefined}
						class="px-3.5 py-2 rounded-md text-xs sm:text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB] dark:focus-visible:outline-[#3B82F6] {activePage === link.id
							? 'bg-[#EFF6FF] text-[#1D4ED8] border border-[#BFDBFE] dark:bg-[#3B82F6]/14 dark:text-[#60A5FA] dark:border-[#3B82F6]/30'
							: 'text-[#52525B] dark:text-[#A1A1AA] border border-transparent hover:text-[#111113] dark:hover:text-[#FAFAFA] hover:bg-[#F7F7F8] dark:hover:bg-[#202026]'}"
					>
						{link.label}
					</a>
				{/each}
			</nav>

			<div class="prose dark:prose-invert prose-base sm:prose-lg max-w-none break-words prose-headings:text-[#111113] dark:prose-headings:text-[#FAFAFA] prose-headings:font-semibold prose-headings:tracking-tight prose-p:text-[#52525B] dark:prose-p:text-[#A1A1AA] prose-p:leading-relaxed prose-a:text-[#1D4ED8] dark:prose-a:text-[#60A5FA] prose-a:underline-offset-4 hover:prose-a:text-[#111113] dark:hover:prose-a:text-[#FAFAFA] prose-strong:text-[#111113] dark:prose-strong:text-[#FAFAFA] prose-li:text-[#52525B] dark:prose-li:text-[#A1A1AA] prose-hr:border-[#ECECEF] dark:prose-hr:border-[#1F1F24]">
				<slot />
			</div>
		</div>
	</div>
</main>

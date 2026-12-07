<script lang="ts">
	import Head from '$lib/components/Head.svelte';
	import type { PageData } from './$types';

	export let data: PageData;

	function formatDate(dateStr: string) {
		return new Date(dateStr).toLocaleDateString('fr-FR', {
			year: 'numeric',
			month: 'long',
			day: 'numeric'
		});
	}

	function stripHtmlAndTruncate(html: string, length: number) {
		const text = html.replace(/<[^>]*>/g, '').replace(/#+\s/g, '').replace(/\*\*/g, '').replace(/[-*]\s/g, '');
		return text.substring(0, length) + (text.length > length ? '...' : '');
	}
</script>

<Head
	title="Patch Notes - Plinkk"
	description="Historique des mises à jour et nouveautés de Plinkk."
/>

<div class="min-h-screen bg-[#FFFFFF] dark:bg-[#09090B] text-[#111113] dark:text-[#FAFAFA]">
	<div class="mx-auto max-w-4xl px-4 sm:px-6 py-16 sm:py-24">
		<header class="mb-12 sm:mb-16 border-b border-[#ECECEF] dark:border-[#1F1F24] pb-8">
			<p class="text-sm font-semibold text-[#1D4ED8] dark:text-[#60A5FA] mb-2">Journal des versions</p>
			<h1 class="text-3xl font-extrabold tracking-[-0.025em] text-[#111113] dark:text-[#FAFAFA] sm:text-5xl">
				Patch Notes Plinkk
			</h1>
			<p class="mt-4 text-base text-[#52525B] dark:text-[#A1A1AA]">Historique des mises à jour et améliorations de Plinkk.</p>
		</header>

		{#if data.patchNotes && data.patchNotes.length > 0}
			<div class="relative space-y-5 before:hidden sm:before:block before:absolute before:left-[15px] before:top-3 before:bottom-3 before:w-px before:bg-[#E2E2E6] dark:before:bg-[#27272D]">
				{#each data.patchNotes as note, index}
					<a href="/patch-notes/{note.version}" class="block group sm:pl-10 relative">
						<span
							class="hidden sm:flex absolute left-[11px] top-8 h-2.5 w-2.5 rounded-full bg-[#FFFFFF] dark:bg-[#09090B] border-2 border-[#2563EB] dark:border-[#3B82F6] group-hover:bg-[#2563EB] dark:group-hover:bg-[#3B82F6] transition-colors"
							aria-hidden="true"
						></span>

						<article class="bg-[#FFFFFF] dark:bg-[#16161A] rounded-lg border border-[#E4E4E7] dark:border-[#27272D] shadow-[0_1px_2px_rgba(17,17,19,0.04)] p-6 sm:p-8 hover:border-[#D4D4D8] dark:hover:border-[#3F3F46] hover:bg-[#F7F7F8]/60 dark:hover:bg-[#202026]/60 transition-colors">
							<div class="flex flex-wrap items-start justify-between gap-3 mb-4">
								<div class="flex min-w-0 flex-1 items-center gap-3">
									<span class="flex h-7 w-7 items-center justify-center rounded-md bg-[#F7F7F8] dark:bg-[#111114] border border-[#E2E2E6] dark:border-[#27272D] text-xs font-semibold tabular-nums text-[#52525B] dark:text-[#A1A1AA] shrink-0">
										{index + 1}
									</span>
									<h2 class="min-w-0 text-lg sm:text-xl font-bold text-[#111113] dark:text-[#FAFAFA] group-hover:text-[#1D4ED8] dark:group-hover:text-[#60A5FA] transition-colors truncate">
										{note.title}
									</h2>
								</div>
								<span class="inline-block shrink-0 px-2.5 py-1 rounded-md text-xs font-semibold tabular-nums bg-[#EFF6FF] dark:bg-[#3B82F6]/14 text-[#1D4ED8] dark:text-[#60A5FA] border border-[#BFDBFE] dark:border-[#3B82F6]/30">
									v{note.version}
								</span>
							</div>

							<div class="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs sm:text-sm text-[#71717A] mb-4">
								<time datetime={note.publishedAt}>{formatDate(note.publishedAt)}</time>
								{#if note.createdBy}
									<div class="flex min-w-0 items-center gap-2 text-[#52525B] dark:text-[#A1A1AA]">
										{#if note.createdBy.image}
											<img src={note.createdBy.image} alt={note.createdBy.name} class="w-5 h-5 rounded-full object-cover border border-[#E2E2E6] dark:border-[#27272D]" />
										{:else}
											<div class="w-5 h-5 rounded-full bg-[#EFF6FF] dark:bg-[#3B82F6]/14 border border-[#BFDBFE] dark:border-[#3B82F6]/30 flex items-center justify-center text-[10px] font-semibold text-[#1D4ED8] dark:text-[#60A5FA]">
												{note.createdBy.name.charAt(0).toUpperCase()}
											</div>
										{/if}
										<span class="break-words">{note.createdBy.name}</span>
									</div>
								{/if}
							</div>

							<p class="break-words text-[#52525B] dark:text-[#A1A1AA] text-sm leading-relaxed line-clamp-2">
								{stripHtmlAndTruncate(note.content, 200)}
							</p>

							<div class="mt-5 inline-flex items-center gap-1.5 text-[#1D4ED8] dark:text-[#60A5FA] text-sm font-semibold group-hover:text-[#111113] dark:group-hover:text-[#FAFAFA] transition-colors">
								<span>Lire les notes</span>
								<span class="arrow-icon" aria-hidden="true">→</span>
							</div>
						</article>
					</a>
				{/each}
			</div>
		{:else}
			<div class="rounded-lg bg-[#F7F7F8] dark:bg-[#111114] border border-[#E4E4E7] dark:border-[#27272D] text-center py-16 px-6">
				<p class="text-base text-[#52525B] dark:text-[#A1A1AA]">Aucune mise à jour publiée pour le moment.</p>
			</div>
		{/if}
	</div>
</div>

<style>
	@media (prefers-reduced-motion: no-preference) {
		.arrow-icon {
			transition: transform 180ms ease;
		}
		.group:hover .arrow-icon {
			transform: translateX(3px);
		}
	}
</style>

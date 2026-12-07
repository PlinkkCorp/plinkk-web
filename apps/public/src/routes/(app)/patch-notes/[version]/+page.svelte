<script lang="ts">
	import Head from '$lib/components/Head.svelte';
	import SvelteMarkdown from '@humanspeak/svelte-markdown';
	import type { PageData } from './$types';

	export let data: PageData;
	const { patchNote } = data;

	function formatDate(dateStr: string) {
		return new Date(dateStr).toLocaleDateString('fr-FR', {
			year: 'numeric',
			month: 'long',
			day: 'numeric'
		});
	}
</script>

<Head
	title="{patchNote.title} - Patch Notes - Plinkk"
	description="Détails de la mise à jour Plinkk v{patchNote.version}."
/>

<div class="min-h-screen bg-[#FFFFFF] dark:bg-[#09090B] text-[#111113] dark:text-[#FAFAFA]">
	<div class="mx-auto max-w-4xl px-4 sm:px-6 py-16 sm:py-24">
		<a
			href="/patch-notes"
			class="inline-flex items-center gap-2 px-3 py-2 rounded-md text-sm font-medium text-[#52525B] dark:text-[#A1A1AA] hover:text-[#111113] dark:hover:text-[#FAFAFA] hover:bg-[#F7F7F8] dark:hover:bg-[#16161A] transition-colors mb-6 sm:mb-8"
		>
			<span aria-hidden="true">←</span> Retour aux patch notes
		</a>

		<article class="bg-[#FFFFFF] dark:bg-[#16161A] rounded-lg border border-[#E4E4E7] dark:border-[#27272D] shadow-[0_1px_2px_rgba(17,17,19,0.04)] p-6 sm:p-10 md:p-12">
			<header class="mb-8 pb-8 border-b border-[#ECECEF] dark:border-[#1F1F24]">
				<div class="flex items-center gap-3 mb-4">
					<span class="inline-block px-2.5 py-1 rounded-md text-xs font-semibold tabular-nums bg-[#EFF6FF] dark:bg-[#3B82F6]/14 text-[#1D4ED8] dark:text-[#60A5FA] border border-[#BFDBFE] dark:border-[#3B82F6]/30">
						v{patchNote.version}
					</span>
				</div>
				<h1 class="break-words text-2xl sm:text-4xl font-extrabold tracking-[-0.025em] text-[#111113] dark:text-[#FAFAFA] mb-5">
					{patchNote.title}
				</h1>

				<div class="flex flex-col gap-3 text-sm text-[#71717A] sm:flex-row sm:items-center sm:gap-6">
					<time datetime={patchNote.publishedAt}>
						{formatDate(patchNote.publishedAt)}
					</time>

					{#if patchNote.createdBy}
						<div class="flex items-center gap-2 text-[#52525B] dark:text-[#A1A1AA]">
							{#if patchNote.createdBy.image}
								<img
									src={patchNote.createdBy.image}
									alt={patchNote.createdBy.name}
									class="w-6 h-6 rounded-full object-cover border border-[#E2E2E6] dark:border-[#27272D]"
								/>
							{:else}
								<div class="w-6 h-6 rounded-full bg-[#EFF6FF] dark:bg-[#3B82F6]/14 border border-[#BFDBFE] dark:border-[#3B82F6]/30 flex items-center justify-center text-xs font-semibold text-[#1D4ED8] dark:text-[#60A5FA]">
									{patchNote.createdBy.name.charAt(0).toUpperCase()}
								</div>
							{/if}
							<span class="break-words">{patchNote.createdBy.name}</span>
						</div>
					{/if}
				</div>
			</header>

			<div class="prose dark:prose-invert max-w-none prose-p:text-[#52525B] dark:prose-p:text-[#A1A1AA] prose-strong:text-[#111113] dark:prose-strong:text-[#FAFAFA] prose-a:text-[#1D4ED8] dark:prose-a:text-[#60A5FA] prose-li:text-[#52525B] dark:prose-li:text-[#A1A1AA]">
				<div class="patch-note-content overflow-x-auto break-words text-[#52525B] dark:text-[#A1A1AA] leading-relaxed">
					<SvelteMarkdown source={patchNote.content} />
				</div>
			</div>

			<footer class="mt-12 pt-8 border-t border-[#ECECEF] dark:border-[#1F1F24] text-center">
				<p class="text-sm text-[#52525B] dark:text-[#A1A1AA] mb-6">Merci de votre soutien !</p>
				<a
					href="/patch-notes"
					class="inline-flex items-center gap-2 px-6 py-3 rounded-md bg-[#111113] dark:bg-[#FAFAFA] hover:bg-[#27272A] dark:hover:bg-[#E4E4E7] text-[#FFFFFF] dark:text-[#09090B] text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB]"
				>
					Voir tous les patchs
				</a>
			</footer>
		</article>
	</div>
</div>

<style>
	:global(.patch-note-content h2) {
		font-size: 1.375rem;
		font-weight: 700;
		color: #111113;
		margin-top: 2rem;
		margin-bottom: 0.75rem;
		letter-spacing: -0.02em;
	}
	:global(.dark .patch-note-content h2) {
		color: #fafafa;
	}
	:global(.patch-note-content h3) {
		font-size: 1.125rem;
		font-weight: 600;
		color: #1d4ed8;
		margin-top: 1.5rem;
		margin-bottom: 0.5rem;
	}
	:global(.dark .patch-note-content h3) {
		color: #60a5fa;
	}
	:global(.patch-note-content p) {
		margin-bottom: 1rem;
	}
	:global(.patch-note-content img) {
		max-width: 100%;
		height: auto;
		border-radius: 0.5rem;
	}
</style>

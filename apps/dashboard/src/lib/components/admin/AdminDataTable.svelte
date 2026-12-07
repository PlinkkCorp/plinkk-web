<script lang="ts">
	import type { Snippet } from 'svelte';
	import { SectionCard, EmptyState } from '@kotbo/ui';

	interface Props {
		title?: string;
		subtitle?: string;
		loading?: boolean;
		empty?: boolean;
		emptyMessage?: string;
		headerActions?: Snippet;
		head?: Snippet;
		body?: Snippet;
		footer?: Snippet;
	}

	let {
		title,
		subtitle,
		loading = false,
		empty = false,
		emptyMessage = 'Aucune donnée trouvée.',
		headerActions,
		head,
		body,
		footer
	}: Props = $props();
</script>

<div class="min-w-0 w-full">
	<SectionCard {title} description={subtitle} flush actions={headerActions}>
		{#if loading}
			<div class="p-10 text-center text-slate-400 text-sm flex items-center justify-center gap-3">
				<span class="w-4 h-4 border-2 border-violet-500 border-t-transparent rounded-full animate-spin"></span>
				Chargement...
			</div>
		{:else if empty}
			<div class="p-6">
				<EmptyState icon="inbox" title={emptyMessage} reason="nothing-matches" />
			</div>
		{:else}
			<div class="overflow-x-auto w-full min-w-0">
				<table class="w-full text-left border-collapse">
					{#if head}
						<thead class="bg-slate-950/60 border-b border-slate-800 text-[11px] uppercase tracking-wider text-slate-400 font-semibold">
							{@render head()}
						</thead>
					{/if}
					{#if body}
						<tbody class="divide-y divide-slate-800/80 text-sm">
							{@render body()}
						</tbody>
					{/if}
				</table>
			</div>
		{/if}

		{#if footer}
			{@render footer()}
		{/if}
	</SectionCard>
</div>

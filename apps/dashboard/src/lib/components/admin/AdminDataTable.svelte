<script lang="ts">
	import type { Snippet } from 'svelte';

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

<div class="bg-slate-900 border border-slate-800 rounded-3xl overflow-hidden">
	{#if title || headerActions}
		<div class="p-5 sm:p-6 border-b border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
			<div class="min-w-0">
				{#if title}
					<h2 class="font-bold text-white text-lg truncate">{title}</h2>
				{/if}
				{#if subtitle}
					<p class="text-xs text-slate-400 mt-0.5">{subtitle}</p>
				{/if}
			</div>
			{#if headerActions}
				<div class="flex flex-wrap items-center gap-2 shrink-0">
					{@render headerActions()}
				</div>
			{/if}
		</div>
	{/if}

	{#if loading}
		<div class="p-10 text-center text-slate-400 text-sm flex items-center justify-center gap-3">
			<span class="w-4 h-4 border-2 border-violet-500 border-t-transparent rounded-full animate-spin"></span>
			Chargement...
		</div>
	{:else if empty}
		<div class="p-10 text-center text-slate-400 text-sm">
			{emptyMessage}
		</div>
	{:else}
		<div class="overflow-x-auto">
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
</div>

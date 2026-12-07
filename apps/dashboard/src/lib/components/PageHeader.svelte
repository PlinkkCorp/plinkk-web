<script lang="ts">
	import type { Snippet } from 'svelte';

	interface Props {
		title: string;
		subtitle?: string;
		actions?: Snippet;
	}

	let { title, subtitle = '', actions }: Props = $props();
</script>

<div class="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-gradient-to-r from-slate-900 to-slate-800 p-5 sm:p-8 rounded-3xl border border-slate-800 relative overflow-hidden">
	<div class="absolute top-0 right-0 w-64 h-64 bg-violet-600/20 rounded-full blur-3xl -mr-16 -mt-16 pointer-events-none"></div>
	<div class="relative z-10 min-w-0">
		<h1 class="text-2xl sm:text-3xl md:text-4xl font-bold text-white mb-1 sm:mb-2 break-words">{title}</h1>
		{#if subtitle}
			<p class="text-slate-400 text-sm sm:text-base md:text-lg">{subtitle}</p>
		{/if}
	</div>
	{#if actions}
		<div class="relative z-10 flex flex-wrap items-center gap-3 min-w-0 max-w-full">
			{@render actions()}
		</div>
	{/if}
</div>

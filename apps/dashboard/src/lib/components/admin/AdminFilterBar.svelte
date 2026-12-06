<script lang="ts">
	import type { Snippet } from 'svelte';

	interface Props {
		search?: string;
		searchPlaceholder?: string;
		onSearchSubmit?: () => void;
		filters?: Snippet;
		actions?: Snippet;
	}

	let {
		search = $bindable(''),
		searchPlaceholder = 'Rechercher...',
		onSearchSubmit,
		filters,
		actions
	}: Props = $props();

	function handleKeydown(e: KeyboardEvent) {
		if (e.key === 'Enter' && onSearchSubmit) {
			e.preventDefault();
			onSearchSubmit();
		}
	}
</script>

<div class="bg-slate-900/70 border border-slate-800 rounded-2xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
	<div class="flex flex-col sm:flex-row sm:items-center gap-3 flex-1 min-w-0">
		{#if onSearchSubmit !== undefined || search !== undefined}
			<div class="relative flex-1 min-w-0 max-w-md">
				<svg
					class="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
					viewBox="0 0 24 24"
					fill="none"
					stroke="currentColor"
					stroke-width="2"
				>
					<circle cx="11" cy="11" r="8" />
					<path d="m21 21-4.3-4.3" />
				</svg>
				<input
					type="text"
					bind:value={search}
					onkeydown={handleKeydown}
					placeholder={searchPlaceholder}
					class="w-full pl-10 pr-4 py-2 rounded-xl bg-slate-950 border border-slate-800 text-sm text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-violet-500/60"
				/>
			</div>
		{/if}

		{#if filters}
			<div class="flex flex-wrap items-center gap-2.5">
				{@render filters()}
			</div>
		{/if}
	</div>

	{#if actions}
		<div class="flex flex-wrap items-center gap-2.5 shrink-0">
			{@render actions()}
		</div>
	{/if}
</div>

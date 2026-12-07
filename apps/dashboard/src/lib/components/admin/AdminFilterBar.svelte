<script lang="ts">
	import type { Snippet } from 'svelte';
	import { FormInput } from '@kotbo/ui';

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

	function handleSubmit(e: SubmitEvent) {
		e.preventDefault();
		onSearchSubmit?.();
	}
</script>

<div class="bg-slate-900/70 border border-slate-800 rounded-2xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3 min-w-0">
	<div class="flex flex-col sm:flex-row sm:items-center gap-3 flex-1 min-w-0">
		{#if onSearchSubmit !== undefined || search !== undefined}
			<form onsubmit={handleSubmit} class="w-full sm:flex-1 min-w-0 sm:max-w-md">
				<FormInput
					type="text"
					bind:value={search}
					placeholder={searchPlaceholder}
					icon="search"
					ariaLabel={searchPlaceholder}
				/>
			</form>
		{/if}

		{#if filters}
			<div class="flex flex-wrap items-center gap-2.5 min-w-0 max-w-full">
				{@render filters()}
			</div>
		{/if}
	</div>

	{#if actions}
		<div class="flex flex-wrap items-center gap-2.5 shrink-0 min-w-0">
			{@render actions()}
		</div>
	{/if}
</div>

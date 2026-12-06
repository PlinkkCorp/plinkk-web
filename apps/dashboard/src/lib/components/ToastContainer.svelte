<script lang="ts">
	import { toast } from '$lib/stores/toast.svelte';

	const typeClasses: Record<string, string> = {
		success: 'text-emerald-400 border-emerald-500/30',
		error: 'text-rose-400 border-rose-500/30',
		warning: 'text-amber-400 border-amber-500/30',
		info: 'text-white border-slate-800'
	};
</script>

<div class="fixed top-4 right-4 z-[60] flex flex-col items-end gap-2 pointer-events-none max-w-[calc(100vw-2rem)]">
	{#each toast.items as item (item.id)}
		<button
			type="button"
			onclick={() => toast.dismiss(item.id)}
			class="pointer-events-auto max-w-sm w-full rounded-xl px-4 py-3 text-sm shadow-lg border bg-slate-900/95 backdrop-blur flex items-center gap-3 text-left transition-all hover:opacity-90 {typeClasses[item.type] || typeClasses.info}"
		>
			{#if item.type === 'success'}
				<svg class="size-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
					<path d="M20 6L9 17l-5-5" />
				</svg>
			{:else if item.type === 'error'}
				<svg class="size-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
					<circle cx="12" cy="12" r="10" />
					<line x1="12" y1="8" x2="12" y2="12" />
					<line x1="12" y1="16" x2="12.01" y2="16" />
				</svg>
			{:else if item.type === 'warning'}
				<svg class="size-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
					<path d="M12 9v4m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
				</svg>
			{:else}
				<svg class="size-5 shrink-0 text-violet-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
					<circle cx="12" cy="12" r="10" />
					<line x1="12" y1="16" x2="12" y2="12" />
					<line x1="12" y1="8" x2="12.01" y2="8" />
				</svg>
			{/if}
			<span class="break-words min-w-0 flex-1">{item.message}</span>
		</button>
	{/each}
</div>

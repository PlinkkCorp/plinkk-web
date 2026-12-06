<script lang="ts">
	import type { Snippet } from 'svelte';

	interface Props {
		open: boolean;
		title?: string;
		subtitle?: string;
		maxWidth?: string;
		onclose: () => void;
		children?: Snippet;
		footer?: Snippet;
	}

	let {
		open = $bindable(false),
		title = '',
		subtitle = '',
		maxWidth = 'max-w-md',
		onclose,
		children,
		footer
	}: Props = $props();

	function handleKeydown(e: KeyboardEvent) {
		if (open && e.key === 'Escape') {
			onclose();
		}
	}
</script>

<svelte:window onkeydown={handleKeydown} />

{#if open}
	<div class="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label={title || 'Dialogue'}>
		<button
			type="button"
			aria-label="Fermer"
			onclick={onclose}
			class="fixed inset-0 bg-slate-950/80 backdrop-blur-sm transition-opacity cursor-default"
		></button>

		<div class="relative z-10 w-full {maxWidth} rounded-3xl bg-slate-900 border border-slate-800 p-6 sm:p-8 shadow-2xl shadow-black/50 max-h-[90vh] overflow-y-auto">
			{#if title}
				<div class="flex items-start justify-between gap-4 mb-5">
					<div class="min-w-0">
						<h3 class="text-xl font-bold text-white">{title}</h3>
						{#if subtitle}
							<p class="text-sm text-slate-400 mt-1">{subtitle}</p>
						{/if}
					</div>
					<button
						type="button"
						onclick={onclose}
						aria-label="Fermer"
						class="p-2 rounded-xl hover:bg-slate-800 text-slate-400 hover:text-white transition-colors shrink-0"
					>
						<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
							<line x1="18" y1="6" x2="6" y2="18" />
							<line x1="6" y1="6" x2="18" y2="18" />
						</svg>
					</button>
				</div>
			{/if}

			<div>
				{@render children?.()}
			</div>

			{#if footer}
				<div class="mt-6 pt-4 border-t border-slate-800 flex flex-wrap items-center justify-end gap-3">
					{@render footer()}
				</div>
			{/if}
		</div>
	</div>
{/if}

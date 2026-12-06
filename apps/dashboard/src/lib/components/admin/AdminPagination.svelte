<script lang="ts">
	interface Props {
		page: number;
		totalPages: number;
		total?: number;
		label?: string;
		onPageChange: (nextPage: number) => void;
	}

	let { page, totalPages, total, label = 'éléments', onPageChange }: Props = $props();
</script>

{#if totalPages > 1 || total !== undefined}
	<div class="px-5 py-4 border-t border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-400">
		<div>
			{#if total !== undefined}
				<span><strong class="text-slate-200">{total}</strong> {label}</span>
				<span class="mx-2 text-slate-600">•</span>
			{/if}
			<span>Page <strong class="text-slate-200">{page}</strong> sur <strong class="text-slate-200">{Math.max(1, totalPages)}</strong></span>
		</div>

		{#if totalPages > 1}
			<div class="flex items-center gap-2">
				<button
					type="button"
					disabled={page <= 1}
					onclick={() => onPageChange(page - 1)}
					class="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 disabled:opacity-40 disabled:pointer-events-none transition-colors font-medium"
				>
					Précédent
				</button>
				<button
					type="button"
					disabled={page >= totalPages}
					onclick={() => onPageChange(page + 1)}
					class="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 disabled:opacity-40 disabled:pointer-events-none transition-colors font-medium"
				>
					Suivant
				</button>
			</div>
		{/if}
	</div>
{/if}

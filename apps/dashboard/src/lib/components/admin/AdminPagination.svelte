<script lang="ts">
	import { Button } from '@kotbo/ui';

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
	<div class="px-4 sm:px-5 py-4 border-t border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-400">
		<div class="flex flex-wrap items-center justify-center sm:justify-start gap-x-2 gap-y-1 text-center sm:text-left">
			{#if total !== undefined}
				<span><strong class="text-slate-200">{total}</strong> {label}</span>
				<span class="text-slate-600">•</span>
			{/if}
			<span>Page <strong class="text-slate-200">{page}</strong> sur <strong class="text-slate-200">{Math.max(1, totalPages)}</strong></span>
		</div>

		{#if totalPages > 1}
			<div class="flex items-center gap-2 shrink-0">
				<Button
					variant="secondary"
					size="sm"
					disabled={page <= 1}
					onclick={() => onPageChange(page - 1)}
				>
					Précédent
				</Button>
				<Button
					variant="secondary"
					size="sm"
					disabled={page >= totalPages}
					onclick={() => onPageChange(page + 1)}
				>
					Suivant
				</Button>
			</div>
		{/if}
	</div>
{/if}

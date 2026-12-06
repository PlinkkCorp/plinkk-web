<script lang="ts">
	import type { Snippet } from 'svelte';

	interface Props {
		label: string;
		value: string | number;
		subtext?: string;
		iconBg?: string;
		iconColor?: string;
		icon?: Snippet;
	}

	let {
		label,
		value,
		subtext = '',
		iconBg = 'bg-violet-500/10',
		iconColor = 'text-violet-400',
		icon
	}: Props = $props();
</script>

<div class="bg-slate-900/50 border border-slate-800 p-5 sm:p-6 rounded-2xl hover:border-slate-700 transition-colors min-w-0">
	<div class="flex items-center justify-between gap-3 mb-3">
		<p class="text-slate-400 text-sm font-medium truncate">{label}</p>
		{#if icon}
			<div class="p-2.5 rounded-xl shrink-0 {iconBg} {iconColor}">
				{@render icon()}
			</div>
		{/if}
	</div>
	<p class="text-2xl sm:text-3xl font-bold text-white tracking-tight truncate">{value}</p>
	{#if subtext}
		<p class="text-xs text-slate-500 mt-1 truncate">{subtext}</p>
	{/if}
</div>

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
		iconBg = 'bg-[#F7F7F8] dark:bg-[#111114]',
		iconColor = 'text-[#52525B] dark:text-[#A1A1AA]',
		icon
	}: Props = $props();
</script>

<div class="stat-kpi bg-[#FFFFFF] dark:bg-[#16161A] border border-[#E4E4E7] dark:border-[#27272D] hover:border-[#D4D4D8] dark:hover:border-[#3F3F46] rounded-lg p-5 sm:p-6 shadow-[0_1px_2px_rgba(17,17,19,0.04)] transition-colors min-w-0">
	<div class="flex items-center justify-between gap-3 mb-3">
		<p class="text-[#52525B] dark:text-[#A1A1AA] text-sm font-medium truncate">{label}</p>
		{#if icon}
			<div class="p-2.5 rounded-md shrink-0 border border-[#ECECEF] dark:border-[#1F1F24] {iconBg} {iconColor}">
				{@render icon()}
			</div>
		{/if}
	</div>
	<p class="tabular-nums text-2xl sm:text-3xl font-bold text-[#111113] dark:text-[#FAFAFA] tracking-tight truncate">{value}</p>
	{#if subtext}
		<p class="text-xs text-[#71717A] mt-1.5 truncate">{subtext}</p>
	{/if}
</div>

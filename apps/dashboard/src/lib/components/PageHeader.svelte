<script lang="ts">
	import type { Snippet } from 'svelte';

	interface Props {
		title: string;
		subtitle?: string;
		actions?: Snippet;
	}

	let { title, subtitle = '', actions }: Props = $props();
</script>

<div class="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-[#FFFFFF] dark:bg-[#16161A] p-5 sm:p-7 rounded-lg border border-[#E4E4E7] dark:border-[#27272D] shadow-[0_1px_2px_rgba(17,17,19,0.04)]">
	<div class="min-w-0">
		<h1 class="font-['Plus_Jakarta_Sans','Inter',sans-serif] text-2xl sm:text-3xl font-bold tracking-tight text-[#111113] dark:text-[#FAFAFA] mb-1 break-words">{title}</h1>
		{#if subtitle}
			<p class="text-[#52525B] dark:text-[#A1A1AA] text-sm sm:text-base">{subtitle}</p>
		{/if}
	</div>
	{#if actions}
		<div class="flex flex-wrap items-center gap-3 min-w-0 max-w-full">
			{@render actions()}
		</div>
	{/if}
</div>

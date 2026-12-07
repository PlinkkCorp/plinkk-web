<script lang="ts">
	import type { Snippet } from 'svelte';
	import { Modal as KotboModal } from '@kotbo/ui';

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

	let size = $derived<'sm' | 'md' | 'lg' | 'xl' | 'full'>(
		maxWidth.includes('max-w-sm')
			? 'sm'
			: maxWidth.includes('max-w-2xl') || maxWidth.includes('max-w-3xl')
				? 'xl'
				: maxWidth.includes('max-w-lg') || maxWidth.includes('max-w-xl')
					? 'lg'
					: maxWidth.includes('max-w-4xl') || maxWidth.includes('max-w-5xl')
						? 'full'
						: 'md'
	);
</script>

<KotboModal bind:open {title} {subtitle} {size} onClose={onclose} {children} {footer} />

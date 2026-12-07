<script lang="ts">
	import { ConfirmModal } from '@kotbo/ui';

	interface Props {
		open: boolean;
		title: string;
		message: string;
		confirmLabel?: string;
		cancelLabel?: string;
		danger?: boolean;
		loading?: boolean;
		onconfirm: () => void | Promise<void>;
		oncancel: () => void;
	}

	let {
		open = $bindable(false),
		title,
		message,
		confirmLabel = 'Confirmer',
		cancelLabel = 'Annuler',
		danger = true,
		loading = false,
		onconfirm,
		oncancel
	}: Props = $props();
</script>

<ConfirmModal
	bind:open
	{title}
	description={message}
	{confirmLabel}
	{cancelLabel}
	variant={danger ? 'danger' : 'default'}
	{loading}
	onConfirm={onconfirm}
	onCancel={oncancel}
/>

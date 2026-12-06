<script lang="ts">
	import Modal from '$lib/components/Modal.svelte';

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

<Modal {open} {title} onclose={oncancel}>
	<p class="text-sm text-slate-300 leading-relaxed">{message}</p>

	{#snippet footer()}
		<button
			type="button"
			disabled={loading}
			onclick={oncancel}
			class="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-sm font-medium transition-colors disabled:opacity-50"
		>
			{cancelLabel}
		</button>
		<button
			type="button"
			disabled={loading}
			onclick={onconfirm}
			class="px-4 py-2 rounded-xl text-sm font-semibold text-white transition-colors disabled:opacity-50 {danger ? 'bg-rose-600 hover:bg-rose-500' : 'bg-violet-600 hover:bg-violet-500'}"
		>
			{loading ? 'Traitement...' : confirmLabel}
		</button>
	{/snippet}
</Modal>

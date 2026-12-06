<script lang="ts">
	import { goto, invalidateAll } from '$app/navigation';
	import PageHeader from '$lib/components/PageHeader.svelte';
	import AdminStatusBadge from '$lib/components/admin/AdminStatusBadge.svelte';
	import { toast } from '$lib/stores/toast.svelte';

	let { data } = $props();
	let busy = $state(false);

	const theme = $derived(data.theme);

	async function runAction(action: string, method = 'POST') {
		busy = true;
		try {
			const url = action
				? `/api/themes/${encodeURIComponent(theme.id)}/${action}`
				: `/api/themes/${encodeURIComponent(theme.id)}`;
			const res = await fetch(url, { method });
			if (res.ok) {
				toast.show('Action effectuée', 'success');
				if (method === 'DELETE') {
					await goto('/admin/themes');
				} else {
					await invalidateAll();
				}
			} else {
				toast.show('Erreur lors de la modération', 'error');
			}
		} catch {
			toast.show('Erreur réseau', 'error');
		} finally {
			busy = false;
		}
	}
</script>

<svelte:head>
	<title>{theme.name} — Aperçu thème Admin</title>
</svelte:head>

<div class="space-y-6">
	<PageHeader
		title={theme.name}
		subtitle={theme.description || 'Aperçu du thème soumis'}
	>
		{#snippet actions()}
			<a
				href="/admin/themes"
				class="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-sm font-medium"
			>
				← Retour
			</a>
			{#if theme.status !== 'APPROVED'}
				<button
					type="button"
					disabled={busy}
					onclick={() => runAction('approve')}
					class="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold"
				>
					Approuver
				</button>
			{/if}
			{#if theme.status !== 'REJECTED'}
				<button
					type="button"
					disabled={busy}
					onclick={() => runAction('reject')}
					class="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-sm font-semibold"
				>
					Rejeter
				</button>
			{/if}
		{/snippet}
	</PageHeader>

	<div class="bg-slate-900 border border-slate-800 rounded-3xl p-6 space-y-4">
		<div class="flex flex-wrap items-center gap-3">
			<AdminStatusBadge status={theme.status} size="md" />
			<span class="text-xs text-slate-400">
				Auteur : <strong class="text-slate-200">{theme.author?.userName || 'Inconnu'}</strong>
			</span>
		</div>

		<div>
			<h3 class="text-sm font-semibold text-white mb-2">Configuration JSON du thème</h3>
			<pre class="bg-slate-950 border border-slate-800 rounded-2xl p-4 text-xs text-slate-300 overflow-x-auto max-h-[500px]">{JSON.stringify(theme.data, null, 2)}</pre>
		</div>
	</div>
</div>

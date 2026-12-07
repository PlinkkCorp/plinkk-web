<script lang="ts">
	import { goto, invalidateAll } from '$app/navigation';
	import PageHeader from '$lib/components/PageHeader.svelte';
	import { Button, SectionCard } from '@kotbo/ui';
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

<div class="space-y-6 min-w-0">
	<PageHeader
		title={theme.name}
		subtitle={theme.description || 'Aperçu du thème soumis'}
	>
		{#snippet actions()}
			<Button href="/admin/themes" variant="secondary" size="sm" icon="arrow-left">
				Retour
			</Button>
			{#if theme.status !== 'APPROVED'}
				<Button variant="primary" size="sm" disabled={busy} onclick={() => runAction('approve')}>
					Approuver
				</Button>
			{/if}
			{#if theme.status !== 'REJECTED'}
				<Button variant="danger" size="sm" disabled={busy} onclick={() => runAction('reject')}>
					Rejeter
				</Button>
			{/if}
		{/snippet}
	</PageHeader>

	<SectionCard title="Configuration JSON du thème">
		<div class="space-y-4">
			<div class="flex flex-wrap items-center gap-3">
				<AdminStatusBadge status={theme.status} size="md" />
				<span class="text-xs text-slate-400">
					Auteur : <strong class="text-slate-200">{theme.author?.userName || 'Inconnu'}</strong>
				</span>
			</div>

			<pre class="bg-slate-950 border border-slate-800 rounded-2xl p-4 text-xs text-slate-300 overflow-x-auto max-w-full max-h-[500px]">{JSON.stringify(theme.data, null, 2)}</pre>
		</div>
	</SectionCard>
</div>

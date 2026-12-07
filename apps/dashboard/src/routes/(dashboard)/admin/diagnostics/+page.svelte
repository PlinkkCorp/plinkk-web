<script lang="ts">
	import { onMount } from 'svelte';
	import PageHeader from '$lib/components/PageHeader.svelte';
	import { Button, FormSelect, RefreshButton, StatTile } from '@kotbo/ui';
	import AdminDataTable from '$lib/components/admin/AdminDataTable.svelte';
	import AdminFilterBar from '$lib/components/admin/AdminFilterBar.svelte';
	import AdminStatusBadge from '$lib/components/admin/AdminStatusBadge.svelte';
	import { toast } from '$lib/stores/toast.svelte';

	interface MetricItem {
		kind: 'db' | 'route' | 'task';
		key: string;
		count: number;
		avgMs: number;
		p95Ms: number;
		maxMs: number;
		lastMs: number;
		lastAt: string;
		errorCount: number;
		lastError: string | null;
	}

	let items = $state<MetricItem[]>([]);
	let startedAt = $state('');
	let totalRecorded = $state(0);
	let loading = $state(true);
	let kind = $state('all');
	let sort = $state('maxMs');
	let search = $state('');

	async function loadMetrics() {
		loading = true;
		try {
			const params = new URLSearchParams({ kind, sort });
			if (search.trim()) params.set('q', search.trim());
			const res = await fetch(`/admin/diagnostics/api?${params.toString()}`);
			if (!res.ok) throw new Error();
			const json = await res.json();
			items = json.items || [];
			startedAt = json.startedAt || '';
			totalRecorded = json.totalRecorded || 0;
		} catch {
			toast.show('Impossible de charger les métriques', 'error');
		} finally {
			loading = false;
		}
	}

	async function resetMetrics() {
		try {
			const res = await fetch('/admin/diagnostics/api', { method: 'DELETE' });
			if (!res.ok) throw new Error();
			toast.show('Métriques réinitialisées', 'success');
			await loadMetrics();
		} catch {
			toast.show('Erreur lors de la réinitialisation', 'error');
		}
	}

	onMount(() => {
		loadMetrics();
	});

	const slowestMs = $derived(items.length ? Math.max(...items.map((i) => i.maxMs)) : 0);
	const totalErrors = $derived(items.reduce((acc, i) => acc + i.errorCount, 0));
</script>

<svelte:head>
	<title>Diagnostics Backend — Admin Plinkk</title>
</svelte:head>

<div class="space-y-6 min-w-0">
	<PageHeader
		title="Diagnostics requêtes lentes"
		subtitle={startedAt ? `Mesures en mémoire depuis ${new Date(startedAt).toLocaleString('fr-FR')}` : 'Mesures backend en mémoire'}
	>
		{#snippet actions()}
			<RefreshButton onclick={loadMetrics} {loading} />
			<Button variant="danger" size="sm" onclick={resetMetrics}>Réinitialiser</Button>
		{/snippet}
	</PageHeader>

	<div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
		<StatTile icon="activity" variant="primary" label="Exécutions mesurées" value={totalRecorded} />
		<StatTile icon="clock" variant="warning" label="Pic max (ms)" value={`${slowestMs.toFixed(1)} ms`} />
		<StatTile icon="alert-triangle" variant="danger" label="Erreurs capturées" value={totalErrors} />
	</div>

	<AdminFilterBar
		bind:search
		searchPlaceholder="Filtrer par requête ou route..."
		onSearchSubmit={loadMetrics}
	>
		{#snippet filters()}
			<FormSelect bind:value={kind} onchange={loadMetrics} ariaLabel="Type">
				<option value="all">Tout (DB + Routes)</option>
				<option value="db">Requêtes DB (Prisma/SQL)</option>
				<option value="route">Routes HTTP / Load</option>
			</FormSelect>
			<FormSelect bind:value={sort} onchange={loadMetrics} ariaLabel="Trier par">
				<option value="maxMs">Plus lente (Max ms)</option>
				<option value="p95Ms">P95 ms</option>
				<option value="avgMs">Moyenne ms</option>
				<option value="count">Nombre appels</option>
			</FormSelect>
			<Button variant="primary" size="sm" onclick={loadMetrics}>Filtrer</Button>
		{/snippet}
	</AdminFilterBar>

	<AdminDataTable
		title="Agrégats par requête / endpoint"
		{loading}
		empty={items.length === 0}
		emptyMessage="Aucune mesure enregistrée."
	>
		{#snippet head()}
			<tr>
				<th class="px-4 py-3">Type</th>
				<th class="px-4 py-3">Cible</th>
				<th class="px-4 py-3 text-right">Appels</th>
				<th class="px-4 py-3 text-right">Moy (ms)</th>
				<th class="px-4 py-3 text-right">P95 (ms)</th>
				<th class="px-4 py-3 text-right">Max (ms)</th>
				<th class="px-4 py-3 text-right">Erreurs</th>
			</tr>
		{/snippet}

		{#snippet body()}
			{#each items as item (`${item.kind}:${item.key}`)}
				<tr class="hover:bg-slate-800/30">
					<td class="px-4 py-3">
						<AdminStatusBadge status={item.kind === 'db' ? 'INFO' : 'ACTIVE'} label={item.kind.toUpperCase()} />
					</td>
					<td class="px-4 py-3 font-mono text-xs text-slate-200 max-w-md truncate" title={item.key}>
						{item.key}
					</td>
					<td class="px-4 py-3 text-right text-slate-300">{item.count}</td>
					<td class="px-4 py-3 text-right text-slate-300">{item.avgMs.toFixed(1)}</td>
					<td class="px-4 py-3 text-right text-slate-300">{item.p95Ms.toFixed(1)}</td>
					<td class="px-4 py-3 text-right font-semibold {item.maxMs >= 200 ? 'text-rose-400' : item.maxMs >= 50 ? 'text-amber-400' : 'text-emerald-400'}">
						{item.maxMs.toFixed(1)}
					</td>
					<td class="px-4 py-3 text-right text-slate-300">{item.errorCount}</td>
				</tr>
			{/each}
		{/snippet}
	</AdminDataTable>
</div>

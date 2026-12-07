<script lang="ts">
	import { onMount } from 'svelte';
	import PageHeader from '$lib/components/PageHeader.svelte';
	import {
		Button,
		FormInput,
		SectionCard,
		StatTile
	} from '@kotbo/ui';
	import AdminDataTable from '$lib/components/admin/AdminDataTable.svelte';
	import AdminFilterBar from '$lib/components/admin/AdminFilterBar.svelte';
	import { toast } from '$lib/stores/toast.svelte';

	let fromDate = $state(new Date(Date.now() - 29 * 86400000).toISOString().slice(0, 10));
	let toDate = $state(new Date().toISOString().slice(0, 10));
	let loading = $state(true);

	let usersSummary = $state<{ total?: number; verified?: number; newInRange?: number }>({});
	let plinkksTotal = $state<{ total?: number }>({});
	let premiumSummary = $state<{ active?: number }>({});
	let userSeries = $state<Array<{ date: string; count: number }>>([]);
	let topPlinkks = $state<
		Array<{ id: string; name: string; slug: string; views: number; user?: { userName: string } }>
	>([]);

	const maxSeriesCount = $derived(
		Math.max(1, ...userSeries.map((p) => Number(p.count || 0)))
	);

	async function loadStats() {
		loading = true;
		try {
			const qs = new URLSearchParams({ from: fromDate, to: toDate, granularity: 'day' }).toString();
			const [uSum, pTot, premSum, uSer, topP] = await Promise.all([
				fetch(`/admin/stats/users/summary?${qs}`).then((r) => (r.ok ? r.json() : {})),
				fetch('/admin/stats/plinkks/total').then((r) => (r.ok ? r.json() : {})),
				fetch('/admin/stats/premium/summary').then((r) => (r.ok ? r.json() : {})),
				fetch(`/admin/stats/users/series?${qs}`).then((r) => (r.ok ? r.json() : { series: [] })),
				fetch('/admin/stats/plinkks/top?page=1&limit=15&sort=views&order=desc').then((r) =>
					r.ok ? r.json() : { items: [] }
				)
			]);
			usersSummary = uSum;
			plinkksTotal = pTot;
			premiumSummary = premSum;
			userSeries = Array.isArray(uSer.series) ? uSer.series : Array.isArray(uSer) ? uSer : [];
			topPlinkks = Array.isArray(topP.items) ? topP.items : Array.isArray(topP.plinkks) ? topP.plinkks : [];
		} catch {
			toast.show('Erreur lors du chargement des statistiques', 'error');
		} finally {
			loading = false;
		}
	}

	onMount(() => {
		loadStats();
	});
</script>

<svelte:head>
	<title>Statistiques — Admin Plinkk</title>
</svelte:head>

<div class="space-y-6">
	<PageHeader
		title="Statistiques de la plateforme"
		subtitle="Croissance des utilisateurs, pages Plinkk et abonnements."
	/>

	<AdminFilterBar>
		{#snippet filters()}
			<div class="flex flex-wrap items-center gap-2 text-xs">
				<span class="text-slate-400">Du</span>
				<FormInput type="date" bind:value={fromDate} ariaLabel="Date de début" />
				<span class="text-slate-400">Au</span>
				<FormInput type="date" bind:value={toDate} ariaLabel="Date de fin" />
				<Button variant="primary" size="sm" onclick={loadStats}>
					Actualiser
				</Button>
			</div>
		{/snippet}
	</AdminFilterBar>

	<div class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
		<StatTile icon="users" variant="primary" label="Utilisateurs totaux" value={usersSummary.total ?? '—'} />
		<StatTile icon="user-plus" variant="success" label="Nouveaux (période)" value={usersSummary.newInRange ?? '—'} />
		<StatTile icon="link" variant="neutral" label="Plinkks créés" value={plinkksTotal.total ?? '—'} />
		<StatTile icon="crown" variant="warning" label="Abonnés Premium" value={premiumSummary.active ?? '—'} />
	</div>

	<SectionCard title="Inscriptions quotidiennes" icon="bar-chart-2">
		{#if loading}
			<div class="py-10 text-center text-slate-400 text-sm">Chargement...</div>
		{:else if userSeries.length === 0}
			<div class="py-10 text-center text-slate-400 text-sm">Aucune donnée sur cette période.</div>
		{:else}
			<div class="h-44 flex items-end gap-1 overflow-x-auto pt-4">
				{#each userSeries as point (point.date)}
					{@const pct = Math.max(4, Math.round((Number(point.count || 0) / maxSeriesCount) * 100))}
					<div class="flex-1 min-w-[8px] flex flex-col items-center gap-1 group" title="{point.date} : {point.count}">
						<div
							class="w-full bg-violet-600/70 group-hover:bg-violet-400 rounded-t-md transition-colors"
							style="height: {pct}%"
						></div>
					</div>
				{/each}
			</div>
		{/if}
	</SectionCard>

	<AdminDataTable
		title="Top Plinkks par vues"
		{loading}
		empty={topPlinkks.length === 0}
		emptyMessage="Aucun Plinkk trouvé."
	>
		{#snippet head()}
			<tr>
				<th class="px-5 py-3.5">Nom</th>
				<th class="px-5 py-3.5">Slug</th>
				<th class="px-5 py-3.5">Auteur</th>
				<th class="px-5 py-3.5 text-right">Vues</th>
			</tr>
		{/snippet}

		{#snippet body()}
			{#each topPlinkks as p (p.id)}
				<tr class="hover:bg-slate-800/30">
					<td class="px-5 py-3.5 font-medium text-white">{p.name}</td>
					<td class="px-5 py-3.5 font-mono text-xs text-slate-300">/{p.slug}</td>
					<td class="px-5 py-3.5 text-xs text-slate-300">{p.user?.userName || '—'}</td>
					<td class="px-5 py-3.5 text-right font-semibold text-white">{p.views}</td>
				</tr>
			{/each}
		{/snippet}
	</AdminDataTable>
</div>

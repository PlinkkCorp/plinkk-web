<script lang="ts">
	import { onMount } from 'svelte';
	import PageHeader from '$lib/components/PageHeader.svelte';
	import AdminDataTable from '$lib/components/admin/AdminDataTable.svelte';
	import AdminFilterBar from '$lib/components/admin/AdminFilterBar.svelte';
	import AdminPagination from '$lib/components/admin/AdminPagination.svelte';
	import AdminStatusBadge from '$lib/components/admin/AdminStatusBadge.svelte';
	import { toast } from '$lib/stores/toast.svelte';

	interface ReportItem {
		id: string;
		reason: string;
		details: string | null;
		status: string;
		createdAt: string;
		reporter: { id: string; userName: string; image: string | null } | null;
		reportedUser: { id: string; userName: string; image: string | null } | null;
		reportedPlinkk: { id: string; name: string; slug: string } | null;
	}

	let reports = $state<ReportItem[]>([]);
	let total = $state(0);
	let page = $state(1);
	const limit = 20;
	let statusFilter = $state('ALL');
	let sort = $state<'desc' | 'asc'>('desc');
	let loading = $state(true);
	let updatingId = $state<string | null>(null);

	const totalPages = $derived(Math.max(1, Math.ceil(total / limit)));

	async function fetchReports() {
		loading = true;
		try {
			const params = new URLSearchParams({
				page: String(page),
				limit: String(limit),
				status: statusFilter,
				sort
			});
			const res = await fetch(`/admin/reports/api?${params.toString()}`);
			if (!res.ok) throw new Error();
			const json = await res.json();
			reports = json.reports || [];
			total = json.total || 0;
		} catch {
			toast.show('Impossible de charger les signalements', 'error');
		} finally {
			loading = false;
		}
	}

	onMount(() => {
		fetchReports();
	});

	async function updateStatus(id: string, status: 'PENDING' | 'RESOLVED' | 'DISMISSED') {
		updatingId = id;
		try {
			const res = await fetch(`/admin/reports/${encodeURIComponent(id)}/status`, {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ status })
			});
			if (res.ok) {
				toast.show('Statut du signalement mis à jour', 'success');
				await fetchReports();
			} else {
				const err = await res.json().catch(() => ({}));
				toast.show(err.error || 'Erreur lors de la mise à jour', 'error');
			}
		} catch {
			toast.show('Erreur réseau', 'error');
		} finally {
			updatingId = null;
		}
	}

	function formatDate(iso: string) {
		return new Date(iso).toLocaleString('fr-FR', { dateStyle: 'medium', timeStyle: 'short' });
	}
</script>

<svelte:head>
	<title>Signalements — Admin Plinkk</title>
</svelte:head>

<div class="space-y-6">
	<PageHeader
		title="Signalements"
		subtitle="Modérez les pages et utilisateurs signalés par la communauté."
	/>

	<AdminFilterBar>
		{#snippet filters()}
			<select
				bind:value={statusFilter}
				onchange={() => {
					page = 1;
					fetchReports();
				}}
				class="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-sm text-slate-200"
			>
				<option value="ALL">Tous les statuts</option>
				<option value="PENDING">En attente</option>
				<option value="RESOLVED">Résolus</option>
				<option value="DISMISSED">Ignorés</option>
			</select>

			<select
				bind:value={sort}
				onchange={() => {
					page = 1;
					fetchReports();
				}}
				class="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-sm text-slate-200"
			>
				<option value="desc">Plus récents</option>
				<option value="asc">Plus anciens</option>
			</select>
		{/snippet}
	</AdminFilterBar>

	<AdminDataTable
		title="Liste des signalements"
		{loading}
		empty={reports.length === 0}
		emptyMessage="Aucun signalement trouvé."
	>
		{#snippet head()}
			<tr>
				<th class="px-5 py-3.5">Cible</th>
				<th class="px-5 py-3.5">Raison</th>
				<th class="px-5 py-3.5">Signalé par</th>
				<th class="px-5 py-3.5">Statut</th>
				<th class="px-5 py-3.5">Date</th>
				<th class="px-5 py-3.5 text-right">Actions</th>
			</tr>
		{/snippet}

		{#snippet body()}
			{#each reports as r (r.id)}
				<tr class="hover:bg-slate-800/30">
					<td class="px-5 py-3.5">
						<div class="space-y-0.5">
							{#if r.reportedUser}
								<a
									href="/admin?openUser={r.reportedUser.id}"
									class="text-sm font-medium text-violet-400 hover:underline block"
								>
									@{r.reportedUser.userName}
								</a>
							{/if}
							{#if r.reportedPlinkk}
								<span class="text-xs text-slate-400 font-mono block">/{r.reportedPlinkk.slug}</span>
							{/if}
						</div>
					</td>
					<td class="px-5 py-3.5 max-w-xs">
						<p class="text-sm text-white font-medium truncate">{r.reason}</p>
						{#if r.details}
							<p class="text-xs text-slate-400 truncate">{r.details}</p>
						{/if}
					</td>
					<td class="px-5 py-3.5 text-xs text-slate-300">
						{r.reporter?.userName || 'Anonyme'}
					</td>
					<td class="px-5 py-3.5">
						<AdminStatusBadge status={r.status} />
					</td>
					<td class="px-5 py-3.5 text-xs text-slate-400 whitespace-nowrap">
						{formatDate(r.createdAt)}
					</td>
					<td class="px-5 py-3.5 text-right whitespace-nowrap">
						<div class="inline-flex items-center gap-1.5">
							{#if r.status !== 'RESOLVED'}
								<button
									type="button"
									disabled={updatingId === r.id}
									onclick={() => updateStatus(r.id, 'RESOLVED')}
									class="px-2.5 py-1.5 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 text-xs font-medium border border-emerald-500/30"
								>
									Résoudre
								</button>
							{/if}
							{#if r.status !== 'DISMISSED'}
								<button
									type="button"
									disabled={updatingId === r.id}
									onclick={() => updateStatus(r.id, 'DISMISSED')}
									class="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium"
								>
									Ignorer
								</button>
							{/if}
						</div>
					</td>
				</tr>
			{/each}
		{/snippet}

		{#snippet footer()}
			<AdminPagination
				{page}
				{totalPages}
				{total}
				label="signalements"
				onPageChange={(next) => {
					page = next;
					fetchReports();
				}}
			/>
		{/snippet}
	</AdminDataTable>
</div>

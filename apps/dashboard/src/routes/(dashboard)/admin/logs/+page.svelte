<script lang="ts">
	import { onMount } from 'svelte';
	import PageHeader from '$lib/components/PageHeader.svelte';
	import Modal from '$lib/components/Modal.svelte';
	import AdminDataTable from '$lib/components/admin/AdminDataTable.svelte';
	import AdminFilterBar from '$lib/components/admin/AdminFilterBar.svelte';
	import AdminPagination from '$lib/components/admin/AdminPagination.svelte';
	import { toast } from '$lib/stores/toast.svelte';

	interface LogItem {
		id: string;
		adminId?: string;
		adminName?: string;
		userId?: string;
		userName?: string;
		action: string;
		targetId: string | null;
		targetUser: { id: string; userName: string; email: string } | null;
		details: unknown;
		createdAt: string;
		ip: string | null;
	}

	let tab = $state<'admin' | 'user'>('admin');
	let logs = $state<LogItem[]>([]);
	let total = $state(0);
	let page = $state(1);
	const limit = 50;
	let actionFilter = $state('');
	let targetIdFilter = $state('');
	let sort = $state<'desc' | 'asc'>('desc');
	let loading = $state(true);

	let selectedLog = $state<LogItem | null>(null);

	const totalPages = $derived(Math.max(1, Math.ceil(total / limit)));

	async function fetchLogs() {
		loading = true;
		try {
			const params = new URLSearchParams({
				page: String(page),
				limit: String(limit),
				sort
			});
			if (actionFilter.trim()) params.set('action', actionFilter.trim());
			if (targetIdFilter.trim()) params.set('targetId', targetIdFilter.trim());

			const endpoint = tab === 'admin' ? '/admin/logs/api' : '/admin/logs/user-api';
			const res = await fetch(`${endpoint}?${params.toString()}`);
			if (!res.ok) throw new Error();
			const json = await res.json();
			logs = json.logs || [];
			total = json.total || 0;
		} catch {
			toast.show('Impossible de charger les logs', 'error');
		} finally {
			loading = false;
		}
	}

	onMount(() => {
		fetchLogs();
	});

	function formatDate(iso: string) {
		return new Date(iso).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'medium' });
	}
</script>

<svelte:head>
	<title>Logs — Admin Plinkk</title>
</svelte:head>

<div class="space-y-6">
	<PageHeader
		title="Journaux d'audit"
		subtitle="Historique des actions administrateurs et utilisateurs."
	/>

	<AdminFilterBar
		bind:search={actionFilter}
		searchPlaceholder="Filtrer par action (ex: UPDATE_ROLE)..."
		onSearchSubmit={() => {
			page = 1;
			fetchLogs();
		}}
	>
		{#snippet filters()}
			<div class="flex items-center gap-1 bg-slate-950 p-1 rounded-xl border border-slate-800">
				<button
					type="button"
					onclick={() => {
						tab = 'admin';
						page = 1;
						fetchLogs();
					}}
					class="px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors {tab === 'admin'
						? 'bg-violet-600 text-white'
						: 'text-slate-400 hover:text-white'}"
				>
					Admin
				</button>
				<button
					type="button"
					onclick={() => {
						tab = 'user';
						page = 1;
						fetchLogs();
					}}
					class="px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors {tab === 'user'
						? 'bg-violet-600 text-white'
						: 'text-slate-400 hover:text-white'}"
				>
					Utilisateurs
				</button>
			</div>

			<input
				type="text"
				bind:value={targetIdFilter}
				placeholder="Target ID..."
				class="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-sm text-slate-200 w-36"
			/>

			<select
				bind:value={sort}
				onchange={() => {
					page = 1;
					fetchLogs();
				}}
				class="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-sm text-slate-200"
			>
				<option value="desc">Plus récents</option>
				<option value="asc">Plus anciens</option>
			</select>

			<button
				type="button"
				onclick={() => {
					page = 1;
					fetchLogs();
				}}
				class="px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold"
			>
				Filtrer
			</button>
		{/snippet}
	</AdminFilterBar>

	<AdminDataTable
		title={tab === 'admin' ? 'Logs Administrateurs' : 'Logs Utilisateurs'}
		{loading}
		empty={logs.length === 0}
		emptyMessage="Aucun log trouvé."
	>
		{#snippet head()}
			<tr>
				<th class="px-5 py-3.5">Acteur</th>
				<th class="px-5 py-3.5">Action</th>
				<th class="px-5 py-3.5">Cible</th>
				<th class="px-5 py-3.5">IP</th>
				<th class="px-5 py-3.5">Date</th>
				<th class="px-5 py-3.5 text-right">Détails</th>
			</tr>
		{/snippet}

		{#snippet body()}
			{#each logs as log (log.id)}
				<tr class="hover:bg-slate-800/30">
					<td class="px-5 py-3.5 text-sm font-medium text-white whitespace-nowrap">
						{log.adminName || log.userName || 'Système'}
					</td>
					<td class="px-5 py-3.5">
						<span class="px-2.5 py-0.5 rounded-full bg-slate-800 border border-slate-700 text-xs font-mono text-violet-300 whitespace-nowrap">
							{log.action}
						</span>
					</td>
					<td class="px-5 py-3.5 text-xs text-slate-300">
						{#if log.targetUser}
							<a href="/admin?openUser={log.targetUser.id}" class="text-violet-400 hover:underline">
								@{log.targetUser.userName}
							</a>
						{:else if log.targetId}
							<span class="font-mono text-slate-400">{log.targetId}</span>
						{:else}
							<span class="text-slate-500">—</span>
						{/if}
					</td>
					<td class="px-5 py-3.5 text-xs font-mono text-slate-400 whitespace-nowrap">
						{log.ip || '—'}
					</td>
					<td class="px-5 py-3.5 text-xs text-slate-400 whitespace-nowrap">
						{formatDate(log.createdAt)}
					</td>
					<td class="px-5 py-3.5 text-right whitespace-nowrap">
						<button
							type="button"
							onclick={() => (selectedLog = log)}
							class="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium"
						>
							JSON
						</button>
					</td>
				</tr>
			{/each}
		{/snippet}

		{#snippet footer()}
			<AdminPagination
				{page}
				{totalPages}
				{total}
				label="logs"
				onPageChange={(next) => {
					page = next;
					fetchLogs();
				}}
			/>
		{/snippet}
	</AdminDataTable>
</div>

<Modal
	open={selectedLog !== null}
	title={selectedLog ? `Log : ${selectedLog.action}` : ''}
	maxWidth="max-w-xl"
	onclose={() => (selectedLog = null)}
>
	{#if selectedLog}
		<pre class="bg-slate-950 border border-slate-800 rounded-2xl p-4 text-xs text-slate-300 overflow-x-auto max-h-96">{JSON.stringify(selectedLog, null, 2)}</pre>
	{/if}
</Modal>

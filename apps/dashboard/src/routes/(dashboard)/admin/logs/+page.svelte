<script lang="ts">
	import { onMount } from 'svelte';
	import PageHeader from '$lib/components/PageHeader.svelte';
	import { Button, FormInput, FormSelect, Modal, Tabs } from '@kotbo/ui';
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

<div class="space-y-6 min-w-0">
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
			<div class="max-w-full overflow-x-auto no-scrollbar">
				<Tabs
					tabs={[
						{ id: 'admin', label: 'Admin' },
						{ id: 'user', label: 'Utilisateurs' }
					]}
					active={tab}
					onchange={(id) => {
						tab = id as 'admin' | 'user';
						page = 1;
						fetchLogs();
					}}
					label="Source des logs"
				/>
			</div>

			<div class="w-full sm:w-36">
				<FormInput type="text" bind:value={targetIdFilter} placeholder="Target ID..." ariaLabel="Target ID" />
			</div>

			<FormSelect
				bind:value={sort}
				onchange={() => {
					page = 1;
					fetchLogs();
				}}
				ariaLabel="Tri"
			>
				<option value="desc">Plus récents</option>
				<option value="asc">Plus anciens</option>
			</FormSelect>

			<Button
				variant="primary"
				size="sm"
				onclick={() => {
					page = 1;
					fetchLogs();
				}}
			>
				Filtrer
			</Button>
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
						<Button variant="secondary" size="sm" onclick={() => (selectedLog = log)}>
							JSON
						</Button>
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
	size="lg"
	onClose={() => (selectedLog = null)}
>
	{#if selectedLog}
		<pre class="bg-slate-950 border border-slate-800 rounded-2xl p-4 text-xs text-slate-300 overflow-x-auto max-w-full max-h-96">{JSON.stringify(selectedLog, null, 2)}</pre>
	{/if}
</Modal>

<script lang="ts">
	import { invalidateAll } from '$app/navigation';
	import PageHeader from '$lib/components/PageHeader.svelte';
	import Modal from '$lib/components/Modal.svelte';
	import AdminDataTable from '$lib/components/admin/AdminDataTable.svelte';
	import AdminFilterBar from '$lib/components/admin/AdminFilterBar.svelte';
	import AdminStatusBadge from '$lib/components/admin/AdminStatusBadge.svelte';
	import { toast } from '$lib/stores/toast.svelte';

	let { data } = $props();

	let search = $state('');
	let statusFilter = $state('ALL');
	let selectedId = $state<string | null>(null);
	let replyText = $state('');
	let replyStatus = $state('IN_PROGRESS');
	let sending = $state(false);

	const selectedReport = $derived(
		data.bugReports.find((r) => r.id === selectedId) ?? null
	);

	const filtered = $derived.by(() => {
		const q = search.trim().toLowerCase();
		return data.bugReports.filter((r) => {
			if (statusFilter !== 'ALL' && r.status !== statusFilter) return false;
			if (q) {
				const matchMsg = r.message.toLowerCase().includes(q);
				const matchUser = (r.user?.userName || '').toLowerCase().includes(q);
				if (!matchMsg && !matchUser) return false;
			}
			return true;
		});
	});

	function openThread(id: string, currentStatus: string) {
		selectedId = id;
		replyText = '';
		replyStatus = currentStatus === 'PENDING' ? 'IN_PROGRESS' : currentStatus;
	}

	async function updateStatus(id: string, status: string) {
		try {
			const res = await fetch(`/admin/bug-reports/${encodeURIComponent(id)}/resolve`, {
				method: 'POST',
				headers: {
					'Content-Type': 'application/json',
					Accept: 'application/json'
				},
				body: JSON.stringify({ status })
			});
			if (res.ok) {
				toast.show('Statut mis à jour', 'success');
				await invalidateAll();
			} else {
				toast.show('Erreur lors de la mise à jour', 'error');
			}
		} catch {
			toast.show('Erreur réseau', 'error');
		}
	}

	async function sendReply(e: SubmitEvent) {
		e.preventDefault();
		if (!selectedReport || !replyText.trim()) return;
		sending = true;
		try {
			const res = await fetch(
				`/admin/bug-reports/${encodeURIComponent(selectedReport.id)}/respond`,
				{
					method: 'POST',
					headers: {
						'Content-Type': 'application/json',
						Accept: 'application/json'
					},
					body: JSON.stringify({
						message: replyText.trim(),
						level: 'info',
						status: replyStatus
					})
				}
			);
			if (res.ok) {
				toast.show('Réponse envoyée', 'success');
				replyText = '';
				await invalidateAll();
			} else {
				toast.show("Erreur lors de l'envoi", 'error');
			}
		} catch {
			toast.show('Erreur réseau', 'error');
		} finally {
			sending = false;
		}
	}

	function formatDate(iso: string) {
		return new Date(iso).toLocaleString('fr-FR', { dateStyle: 'medium', timeStyle: 'short' });
	}
</script>

<svelte:head>
	<title>Bug Reports — Admin Plinkk</title>
</svelte:head>

<div class="space-y-6">
	<PageHeader
		title="Bug Reports"
		subtitle="Suivez les retours utilisateurs et répondez directement dans le fil."
	/>

	<AdminFilterBar bind:search searchPlaceholder="Rechercher par message ou utilisateur...">
		{#snippet filters()}
			<select
				bind:value={statusFilter}
				class="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-sm text-slate-200"
			>
				<option value="ALL">Tous les statuts</option>
				<option value="PENDING">En attente</option>
				<option value="IN_PROGRESS">En cours</option>
				<option value="RESOLVED">Résolus</option>
			</select>
		{/snippet}
	</AdminFilterBar>

	<AdminDataTable
		title="Rapports de bugs ({filtered.length})"
		empty={filtered.length === 0}
		emptyMessage="Aucun bug report."
	>
		{#snippet head()}
			<tr>
				<th class="px-5 py-3.5">Utilisateur</th>
				<th class="px-5 py-3.5">Message</th>
				<th class="px-5 py-3.5">Statut</th>
				<th class="px-5 py-3.5">Messages</th>
				<th class="px-5 py-3.5">Date</th>
				<th class="px-5 py-3.5 text-right">Actions</th>
			</tr>
		{/snippet}

		{#snippet body()}
			{#each filtered as r (r.id)}
				<tr class="hover:bg-slate-800/30">
					<td class="px-5 py-3.5 text-sm font-medium text-white whitespace-nowrap">
						{r.user?.userName || 'Anonyme'}
					</td>
					<td class="px-5 py-3.5 max-w-md">
						<p class="text-sm text-slate-200 truncate">{r.message}</p>
					</td>
					<td class="px-5 py-3.5">
						<AdminStatusBadge status={r.status} />
					</td>
					<td class="px-5 py-3.5 text-xs text-slate-400">
						{r.thread.length}
					</td>
					<td class="px-5 py-3.5 text-xs text-slate-400 whitespace-nowrap">
						{formatDate(r.createdAt)}
					</td>
					<td class="px-5 py-3.5 text-right whitespace-nowrap">
						<div class="inline-flex items-center gap-2">
							<button
								type="button"
								onclick={() => openThread(r.id, r.status)}
								class="px-3 py-1.5 rounded-xl bg-violet-600/20 hover:bg-violet-600/30 text-violet-300 text-xs font-medium border border-violet-500/30"
							>
								Ouvrir
							</button>
							{#if r.status !== 'RESOLVED'}
								<button
									type="button"
									onclick={() => updateStatus(r.id, 'RESOLVED')}
									class="px-3 py-1.5 rounded-xl bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 text-xs font-medium border border-emerald-500/30"
								>
									Résoudre
								</button>
							{/if}
						</div>
					</td>
				</tr>
			{/each}
		{/snippet}
	</AdminDataTable>
</div>

<Modal
	open={selectedReport !== null}
	title={selectedReport ? `Bug Report — ${selectedReport.user?.userName || 'Anonyme'}` : ''}
	maxWidth="max-w-2xl"
	onclose={() => (selectedId = null)}
>
	{#if selectedReport}
		<div class="space-y-5">
			<div class="flex items-center justify-between gap-3">
				<AdminStatusBadge status={selectedReport.status} size="md" />
				<div class="flex items-center gap-2">
					<button
						type="button"
						onclick={() => updateStatus(selectedReport.id, 'IN_PROGRESS')}
						class="px-2.5 py-1 rounded-lg bg-blue-500/10 text-blue-400 border border-blue-500/20 text-xs font-medium"
					>
						En cours
					</button>
					<button
						type="button"
						onclick={() => updateStatus(selectedReport.id, 'RESOLVED')}
						class="px-2.5 py-1 rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-xs font-medium"
					>
						Résolu
					</button>
				</div>
			</div>

			<div class="space-y-3 max-h-80 overflow-y-auto pr-1">
				{#each selectedReport.thread as msg (msg.id)}
					<div
						class="p-3.5 rounded-2xl border text-sm {msg.from === 'admin'
							? 'bg-violet-600/10 border-violet-500/20 ml-6'
							: 'bg-slate-950 border-slate-800 mr-6'}"
					>
						<div class="flex items-center justify-between gap-2 mb-1 text-[11px] text-slate-400">
							<span class="font-semibold text-slate-200">{msg.userName}</span>
							<span>{formatDate(msg.createdAt)}</span>
						</div>
						<p class="text-slate-200 whitespace-pre-wrap break-words">{msg.message}</p>
					</div>
				{/each}
			</div>

			{#if selectedReport.user}
				<form onsubmit={sendReply} class="space-y-3 pt-3 border-t border-slate-800">
					<textarea
						bind:value={replyText}
						rows="3"
						required
						placeholder="Écrire une réponse à l'utilisateur..."
						class="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white placeholder:text-slate-500"
					></textarea>
					<div class="flex items-center justify-between gap-3">
						<select
							bind:value={replyStatus}
							class="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-200"
						>
							<option value="IN_PROGRESS">Marquer En cours</option>
							<option value="RESOLVED">Marquer Résolu</option>
							<option value="PENDING">Laisser En attente</option>
						</select>
						<button
							type="submit"
							disabled={sending || !replyText.trim()}
							class="px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold disabled:opacity-50"
						>
							{sending ? 'Envoi...' : 'Envoyer la réponse'}
						</button>
					</div>
				</form>
			{/if}
		</div>
	{/if}
</Modal>

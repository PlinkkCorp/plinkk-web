<script lang="ts">
	import { invalidateAll } from '$app/navigation';
	import PageHeader from '$lib/components/PageHeader.svelte';
	import AdminDataTable from '$lib/components/admin/AdminDataTable.svelte';
	import AdminFilterBar from '$lib/components/admin/AdminFilterBar.svelte';
	import AdminStatusBadge from '$lib/components/admin/AdminStatusBadge.svelte';
	import AdminConfirmModal from '$lib/components/admin/AdminConfirmModal.svelte';
	import { toast } from '$lib/stores/toast.svelte';

	let { data } = $props();

	let tab = $state<'submitted' | 'approved' | 'archived' | 'rejected'>('submitted');
	let search = $state('');
	let busyId = $state<string | null>(null);
	let deleteTarget = $state<{ id: string; name: string } | null>(null);
	let deleting = $state(false);

	const activeList = $derived.by(() => {
		const raw =
			tab === 'submitted'
				? data.submitted
				: tab === 'approved'
					? data.approved
					: tab === 'archived'
						? data.archived
						: data.rejected;
		const q = search.trim().toLowerCase();
		if (!q) return raw;
		return raw.filter(
			(t) =>
				t.name.toLowerCase().includes(q) ||
				(t.author?.userName || '').toLowerCase().includes(q) ||
				(t.description || '').toLowerCase().includes(q)
		);
	});

	async function runThemeAction(id: string, action: string, method = 'POST') {
		busyId = id;
		try {
			const url = action ? `/api/themes/${encodeURIComponent(id)}/${action}` : `/api/themes/${encodeURIComponent(id)}`;
			const res = await fetch(url, { method });
			if (res.ok) {
				toast.show('Action effectuée', 'success');
				await invalidateAll();
			} else {
				const err = await res.json().catch(() => ({}));
				toast.show(err.error || 'Erreur lors de la modération', 'error');
			}
		} catch {
			toast.show('Erreur réseau', 'error');
		} finally {
			busyId = null;
		}
	}

	async function confirmDelete() {
		if (!deleteTarget) return;
		deleting = true;
		await runThemeAction(deleteTarget.id, '', 'DELETE');
		deleting = false;
		deleteTarget = null;
	}

	function formatDate(iso: string) {
		return new Date(iso).toLocaleDateString('fr-FR', { dateStyle: 'medium' });
	}
</script>

<svelte:head>
	<title>Modération des thèmes — Admin Plinkk</title>
</svelte:head>

<div class="space-y-6">
	<PageHeader
		title="Modération des thèmes"
		subtitle="Validez, archivez ou rejetez les thèmes soumis par la communauté."
	/>

	<AdminFilterBar bind:search searchPlaceholder="Rechercher un thème ou auteur...">
		{#snippet filters()}
			<div class="flex flex-wrap items-center gap-1 bg-slate-950 p-1 rounded-xl border border-slate-800">
				<button
					type="button"
					onclick={() => (tab = 'submitted')}
					class="px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors {tab === 'submitted'
						? 'bg-violet-600 text-white'
						: 'text-slate-400 hover:text-white'}"
				>
					En attente ({data.submitted.length})
				</button>
				<button
					type="button"
					onclick={() => (tab = 'approved')}
					class="px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors {tab === 'approved'
						? 'bg-violet-600 text-white'
						: 'text-slate-400 hover:text-white'}"
				>
					Approuvés ({data.approved.length})
				</button>
				<button
					type="button"
					onclick={() => (tab = 'archived')}
					class="px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors {tab === 'archived'
						? 'bg-violet-600 text-white'
						: 'text-slate-400 hover:text-white'}"
				>
					Archivés ({data.archived.length})
				</button>
				<button
					type="button"
					onclick={() => (tab = 'rejected')}
					class="px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors {tab === 'rejected'
						? 'bg-violet-600 text-white'
						: 'text-slate-400 hover:text-white'}"
				>
					Rejetés ({data.rejected.length})
				</button>
			</div>
		{/snippet}
	</AdminFilterBar>

	<AdminDataTable
		title="Thèmes"
		empty={activeList.length === 0}
		emptyMessage="Aucun thème dans cette catégorie."
	>
		{#snippet head()}
			<tr>
				<th class="px-5 py-3.5">Nom</th>
				<th class="px-5 py-3.5">Auteur</th>
				<th class="px-5 py-3.5">Statut</th>
				<th class="px-5 py-3.5">Mis à jour</th>
				<th class="px-5 py-3.5 text-right">Actions</th>
			</tr>
		{/snippet}

		{#snippet body()}
			{#each activeList as t (t.id)}
				<tr class="hover:bg-slate-800/30">
					<td class="px-5 py-3.5">
						<p class="font-medium text-white">{t.name}</p>
						{#if t.description}
							<p class="text-xs text-slate-400 truncate max-w-xs">{t.description}</p>
						{/if}
					</td>
					<td class="px-5 py-3.5 text-sm text-slate-300">
						{t.author?.userName || 'Inconnu'}
					</td>
					<td class="px-5 py-3.5">
						{#if 'pendingUpdate' in t && t.pendingUpdate}
							<AdminStatusBadge status="PENDING" label="Mise à jour" />
						{:else if tab === 'submitted'}
							<AdminStatusBadge status="SUBMITTED" />
						{:else if tab === 'approved'}
							<AdminStatusBadge status="APPROVED" />
						{:else if tab === 'archived'}
							<AdminStatusBadge status="ARCHIVED" />
						{:else}
							<AdminStatusBadge status="REJECTED" />
						{/if}
					</td>
					<td class="px-5 py-3.5 text-xs text-slate-400 whitespace-nowrap">
						{formatDate(t.updatedAt)}
					</td>
					<td class="px-5 py-3.5 text-right whitespace-nowrap">
						<div class="inline-flex items-center gap-1.5">
							<a
								href="/admin/themes/{t.id}"
								class="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium"
							>
								Aperçu
							</a>
							{#if tab === 'submitted'}
								{#if 'pendingUpdate' in t && t.pendingUpdate}
									<button
										type="button"
										disabled={busyId === t.id}
										onclick={() => runThemeAction(t.id, 'approve-update')}
										class="px-2.5 py-1.5 rounded-lg bg-emerald-600/20 text-emerald-300 border border-emerald-500/30 text-xs font-medium"
									>
										Approuver MAJ
									</button>
									<button
										type="button"
										disabled={busyId === t.id}
										onclick={() => runThemeAction(t.id, 'reject-update')}
										class="px-2.5 py-1.5 rounded-lg bg-rose-600/20 text-rose-300 border border-rose-500/30 text-xs font-medium"
									>
										Rejeter MAJ
									</button>
								{:else}
									<button
										type="button"
										disabled={busyId === t.id}
										onclick={() => runThemeAction(t.id, 'approve')}
										class="px-2.5 py-1.5 rounded-lg bg-emerald-600/20 text-emerald-300 border border-emerald-500/30 text-xs font-medium"
									>
										Approuver
									</button>
									<button
										type="button"
										disabled={busyId === t.id}
										onclick={() => runThemeAction(t.id, 'reject')}
										class="px-2.5 py-1.5 rounded-lg bg-rose-600/20 text-rose-300 border border-rose-500/30 text-xs font-medium"
									>
										Rejeter
									</button>
								{/if}
							{:else if tab === 'approved'}
								<button
									type="button"
									disabled={busyId === t.id}
									onclick={() => runThemeAction(t.id, 'archive')}
									class="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium"
								>
									Archiver
								</button>
							{:else if tab === 'archived'}
								<button
									type="button"
									disabled={busyId === t.id}
									onclick={() => runThemeAction(t.id, 'unarchive')}
									class="px-2.5 py-1.5 rounded-lg bg-emerald-600/20 text-emerald-300 border border-emerald-500/30 text-xs font-medium"
								>
									Restaurer
								</button>
							{:else}
								<button
									type="button"
									disabled={busyId === t.id}
									onclick={() => runThemeAction(t.id, 'approve')}
									class="px-2.5 py-1.5 rounded-lg bg-emerald-600/20 text-emerald-300 border border-emerald-500/30 text-xs font-medium"
								>
									Approuver
								</button>
							{/if}
							<button
								type="button"
								disabled={busyId === t.id}
								onclick={() => (deleteTarget = { id: t.id, name: t.name })}
								class="px-2.5 py-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 text-xs font-medium"
							>
								Supprimer
							</button>
						</div>
					</td>
				</tr>
			{/each}
		{/snippet}
	</AdminDataTable>
</div>

<AdminConfirmModal
	open={deleteTarget !== null}
	title="Supprimer le thème ?"
	message={deleteTarget ? `Supprimer définitivement le thème "${deleteTarget.name}" ?` : ''}
	confirmLabel="Supprimer"
	loading={deleting}
	onconfirm={confirmDelete}
	oncancel={() => (deleteTarget = null)}
/>

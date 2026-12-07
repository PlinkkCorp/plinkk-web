<script lang="ts">
	import { invalidateAll } from '$app/navigation';
	import PageHeader from '$lib/components/PageHeader.svelte';
	import { Button, Tabs } from '@kotbo/ui';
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

<div class="space-y-6 min-w-0">
	<PageHeader
		title="Modération des thèmes"
		subtitle="Validez, archivez ou rejetez les thèmes soumis par la communauté."
	/>

	<AdminFilterBar bind:search searchPlaceholder="Rechercher un thème ou auteur...">
		{#snippet filters()}
			<div class="w-full sm:w-auto max-w-full overflow-x-auto no-scrollbar">
				<Tabs
					tabs={[
						{ id: 'submitted', label: 'En attente', badge: data.submitted.length },
						{ id: 'approved', label: 'Approuvés', badge: data.approved.length },
						{ id: 'archived', label: 'Archivés', badge: data.archived.length },
						{ id: 'rejected', label: 'Rejetés', badge: data.rejected.length }
					]}
					active={tab}
					onchange={(id) => (tab = id as 'submitted' | 'approved' | 'archived' | 'rejected')}
					label="Statut des thèmes"
				/>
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
							<Button href="/admin/themes/{t.id}" variant="secondary" size="sm">
								Aperçu
							</Button>
							{#if tab === 'submitted'}
								{#if 'pendingUpdate' in t && t.pendingUpdate}
									<Button
										variant="primary"
										size="sm"
										disabled={busyId === t.id}
										onclick={() => runThemeAction(t.id, 'approve-update')}
									>
										Approuver MAJ
									</Button>
									<Button
										variant="danger"
										size="sm"
										disabled={busyId === t.id}
										onclick={() => runThemeAction(t.id, 'reject-update')}
									>
										Rejeter MAJ
									</Button>
								{:else}
									<Button
										variant="primary"
										size="sm"
										disabled={busyId === t.id}
										onclick={() => runThemeAction(t.id, 'approve')}
									>
										Approuver
									</Button>
									<Button
										variant="danger"
										size="sm"
										disabled={busyId === t.id}
										onclick={() => runThemeAction(t.id, 'reject')}
									>
										Rejeter
									</Button>
								{/if}
							{:else if tab === 'approved'}
								<Button
									variant="secondary"
									size="sm"
									disabled={busyId === t.id}
									onclick={() => runThemeAction(t.id, 'archive')}
								>
									Archiver
								</Button>
							{:else if tab === 'archived'}
								<Button
									variant="primary"
									size="sm"
									disabled={busyId === t.id}
									onclick={() => runThemeAction(t.id, 'unarchive')}
								>
									Restaurer
								</Button>
							{:else}
								<Button
									variant="primary"
									size="sm"
									disabled={busyId === t.id}
									onclick={() => runThemeAction(t.id, 'approve')}
								>
									Approuver
								</Button>
							{/if}
							<Button
								variant="ghost"
								size="sm"
								disabled={busyId === t.id}
								onclick={() => (deleteTarget = { id: t.id, name: t.name })}
							>
								Supprimer
							</Button>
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

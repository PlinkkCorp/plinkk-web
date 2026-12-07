<script lang="ts">
	import { invalidateAll } from '$app/navigation';
	import PageHeader from '$lib/components/PageHeader.svelte';
	import { Button, FormInput, FormTextarea, Modal } from '@kotbo/ui';
	import AdminDataTable from '$lib/components/admin/AdminDataTable.svelte';
	import AdminStatusBadge from '$lib/components/admin/AdminStatusBadge.svelte';
	import AdminConfirmModal from '$lib/components/admin/AdminConfirmModal.svelte';
	import { toast } from '$lib/stores/toast.svelte';

	let { data } = $props();

	let createOpen = $state(false);
	let newName = $state('');
	let newDescription = $state('');
	let newWebsite = $state('');
	let creating = $state(false);

	let deleteTarget = $state<{ id: string; name: string } | null>(null);
	let deleting = $state(false);

	async function createPartner(e: SubmitEvent) {
		e.preventDefault();
		if (!newName.trim()) return;
		creating = true;
		try {
			const res = await fetch('/api/admin/partners', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					name: newName.trim(),
					description: newDescription.trim() || undefined,
					websiteUrl: newWebsite.trim() || undefined
				})
			});
			if (res.ok) {
				toast.show('Partenaire créé', 'success');
				createOpen = false;
				newName = '';
				newDescription = '';
				newWebsite = '';
				await invalidateAll();
			} else {
				const err = await res.json().catch(() => ({}));
				toast.show(err.error || 'Erreur lors de la création', 'error');
			}
		} catch {
			toast.show('Erreur réseau', 'error');
		} finally {
			creating = false;
		}
	}

	async function confirmDelete() {
		if (!deleteTarget) return;
		deleting = true;
		try {
			const res = await fetch(`/api/admin/partners/${encodeURIComponent(deleteTarget.id)}`, {
				method: 'DELETE'
			});
			if (res.ok) {
				toast.show('Partenaire supprimé', 'success');
				deleteTarget = null;
				await invalidateAll();
			} else {
				toast.show('Erreur lors de la suppression', 'error');
			}
		} catch {
			toast.show('Erreur réseau', 'error');
		} finally {
			deleting = false;
		}
	}
</script>

<svelte:head>
	<title>Partenaires — Admin Plinkk</title>
</svelte:head>

<div class="space-y-6 min-w-0">
	<PageHeader
		title="Partenaires"
		subtitle="Gérez les partenaires, leurs quêtes et leurs liens affiliés."
	>
		{#snippet actions()}
			<Button variant="primary" size="sm" icon="plus" onclick={() => (createOpen = true)}>
				Nouveau partenaire
			</Button>
		{/snippet}
	</PageHeader>

	<AdminDataTable
		title="Liste des partenaires ({data.partners.length})"
		empty={data.partners.length === 0}
		emptyMessage="Aucun partenaire enregistré."
	>
		{#snippet head()}
			<tr>
				<th class="px-5 py-3.5">Ordre</th>
				<th class="px-5 py-3.5">Partenaire</th>
				<th class="px-5 py-3.5">Quêtes</th>
				<th class="px-5 py-3.5">Statut</th>
				<th class="px-5 py-3.5 text-right">Actions</th>
			</tr>
		{/snippet}

		{#snippet body()}
			{#each data.partners as p (p.id)}
				<tr class="hover:bg-slate-800/30">
					<td class="px-5 py-3.5 text-xs font-mono text-slate-400">#{p.order}</td>
					<td class="px-5 py-3.5">
						<p class="font-medium text-white">{p.name}</p>
						{#if p.description}
							<p class="text-xs text-slate-400 truncate max-w-md">{p.description}</p>
						{/if}
					</td>
					<td class="px-5 py-3.5 text-xs text-slate-300">{p._count.quests}</td>
					<td class="px-5 py-3.5">
						<AdminStatusBadge status={p.isActive ? 'ACTIVE' : 'INACTIVE'} />
					</td>
					<td class="px-5 py-3.5 text-right whitespace-nowrap">
						<div class="inline-flex items-center gap-2">
							<Button href="/admin/partners/{p.id}" variant="secondary" size="sm">
								Éditer
							</Button>
							<Button variant="danger" size="sm" onclick={() => (deleteTarget = { id: p.id, name: p.name })}>
								Supprimer
							</Button>
						</div>
					</td>
				</tr>
			{/each}
		{/snippet}
	</AdminDataTable>
</div>

<Modal bind:open={createOpen} title="Nouveau partenaire" onClose={() => (createOpen = false)}>
	<form onsubmit={createPartner} class="space-y-4">
		<div>
			<label for="partner-name" class="block text-xs font-medium text-slate-400 mb-1.5">Nom</label>
			<FormInput id="partner-name" type="text" required bind:value={newName} />
		</div>
		<div>
			<label for="partner-desc" class="block text-xs font-medium text-slate-400 mb-1.5">Description</label>
			<FormTextarea id="partner-desc" rows={3} bind:value={newDescription} />
		</div>
		<div>
			<label for="partner-web" class="block text-xs font-medium text-slate-400 mb-1.5">Site web</label>
			<FormInput id="partner-web" type="url" bind:value={newWebsite} placeholder="https://..." />
		</div>
		<div class="flex justify-end gap-2 pt-2">
			<Button variant="secondary" onclick={() => (createOpen = false)}>
				Annuler
			</Button>
			<Button type="submit" variant="primary" loading={creating}>
				{creating ? 'Création...' : 'Créer'}
			</Button>
		</div>
	</form>
</Modal>

<AdminConfirmModal
	open={deleteTarget !== null}
	title="Supprimer le partenaire ?"
	message={deleteTarget ? `Supprimer le partenaire "${deleteTarget.name}" et ses quêtes ?` : ''}
	confirmLabel="Supprimer"
	loading={deleting}
	onconfirm={confirmDelete}
	oncancel={() => (deleteTarget = null)}
/>

<script lang="ts">
	import { invalidateAll } from '$app/navigation';
	import PageHeader from '$lib/components/PageHeader.svelte';
	import Modal from '$lib/components/Modal.svelte';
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

<div class="space-y-6">
	<PageHeader
		title="Partenaires"
		subtitle="Gérez les partenaires, leurs quêtes et leurs liens affiliés."
	>
		{#snippet actions()}
			<button
				type="button"
				onclick={() => (createOpen = true)}
				class="px-4 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-sm font-semibold"
			>
				+ Nouveau partenaire
			</button>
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
							<a
								href="/admin/partners/{p.id}"
								class="px-3 py-1.5 rounded-xl bg-violet-600/20 hover:bg-violet-600/30 text-violet-300 text-xs font-medium border border-violet-500/30"
							>
								Éditer
							</a>
							<button
								type="button"
								onclick={() => (deleteTarget = { id: p.id, name: p.name })}
								class="px-3 py-1.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 text-xs font-medium"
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

<Modal bind:open={createOpen} title="Nouveau partenaire" onclose={() => (createOpen = false)}>
	<form onsubmit={createPartner} class="space-y-4">
		<div>
			<label for="partner-name" class="block text-xs font-medium text-slate-400 mb-1.5">Nom</label>
			<input
				id="partner-name"
				type="text"
				required
				bind:value={newName}
				class="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white"
			/>
		</div>
		<div>
			<label for="partner-desc" class="block text-xs font-medium text-slate-400 mb-1.5">Description</label>
			<textarea
				id="partner-desc"
				rows="3"
				bind:value={newDescription}
				class="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white"
			></textarea>
		</div>
		<div>
			<label for="partner-web" class="block text-xs font-medium text-slate-400 mb-1.5">Site web</label>
			<input
				id="partner-web"
				type="url"
				bind:value={newWebsite}
				placeholder="https://..."
				class="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white"
			/>
		</div>
		<div class="flex justify-end gap-2 pt-2">
			<button
				type="button"
				onclick={() => (createOpen = false)}
				class="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 text-sm"
			>
				Annuler
			</button>
			<button
				type="submit"
				disabled={creating}
				class="px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-sm font-semibold disabled:opacity-50"
			>
				{creating ? 'Création...' : 'Créer'}
			</button>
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

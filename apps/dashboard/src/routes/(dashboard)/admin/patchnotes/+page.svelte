<script lang="ts">
	import { invalidateAll } from '$app/navigation';
	import PageHeader from '$lib/components/PageHeader.svelte';
	import Modal from '$lib/components/Modal.svelte';
	import AdminDataTable from '$lib/components/admin/AdminDataTable.svelte';
	import AdminStatusBadge from '$lib/components/admin/AdminStatusBadge.svelte';
	import AdminConfirmModal from '$lib/components/admin/AdminConfirmModal.svelte';
	import { toast } from '$lib/stores/toast.svelte';

	let { data } = $props();

	const perms = $derived(new Set(data.permissions));
	const canCreate = $derived(perms.has('CREATE_PATCHNOTES'));
	const canEdit = $derived(perms.has('EDIT_PATCHNOTES'));
	const canPublish = $derived(perms.has('PUBLISH_PATCHNOTES'));
	const canDelete = $derived(perms.has('DELETE_PATCHNOTES'));

	let modalOpen = $state(false);
	let editingId = $state<string | null>(null);
	let title = $state('');
	let content = $state('');
	let isPublished = $state(false);
	let notifyEveryone = $state(false);
	let saving = $state(false);

	let deleteTarget = $state<{ id: string; title: string } | null>(null);
	let deleting = $state(false);

	function openCreate() {
		editingId = null;
		title = '';
		content = '';
		isPublished = false;
		notifyEveryone = false;
		modalOpen = true;
	}

	function openEdit(note: (typeof data.patchNotes)[number]) {
		editingId = note.id;
		title = note.title;
		content = note.content;
		isPublished = note.isPublished;
		notifyEveryone = false;
		modalOpen = true;
	}

	async function saveNote(e: SubmitEvent) {
		e.preventDefault();
		if (!title.trim() || !content.trim()) return;
		saving = true;
		try {
			const url = editingId
				? `/api/admin/patchnotes/${encodeURIComponent(editingId)}`
				: '/api/admin/patchnotes';
			const method = editingId ? 'PUT' : 'POST';
			const res = await fetch(url, {
				method,
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					title: title.trim(),
					content: content.trim(),
					isPublished,
					notifyEveryone
				})
			});
			if (res.ok) {
				toast.show(editingId ? 'Patch note mise à jour' : 'Patch note créée', 'success');
				modalOpen = false;
				await invalidateAll();
			} else {
				const err = await res.json().catch(() => ({}));
				toast.show(err.message || err.error || 'Erreur lors de la sauvegarde', 'error');
			}
		} catch {
			toast.show('Erreur réseau', 'error');
		} finally {
			saving = false;
		}
	}

	async function confirmDelete() {
		if (!deleteTarget) return;
		deleting = true;
		try {
			const res = await fetch(`/api/admin/patchnotes/${encodeURIComponent(deleteTarget.id)}`, {
				method: 'DELETE'
			});
			if (res.ok) {
				toast.show('Patch note supprimée', 'success');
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

	function formatDate(iso: string | null) {
		if (!iso) return '—';
		return new Date(iso).toLocaleString('fr-FR', { dateStyle: 'medium', timeStyle: 'short' });
	}
</script>

<svelte:head>
	<title>Patchnotes — Admin Plinkk</title>
</svelte:head>

<div class="space-y-6">
	<PageHeader
		title="Patchnotes"
		subtitle="Publiez les nouveautés et mises à jour de la plateforme."
	>
		{#snippet actions()}
			{#if canCreate}
				<button
					type="button"
					onclick={openCreate}
					class="px-4 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-sm font-semibold"
				>
					+ Nouvelle patchnote
				</button>
			{/if}
		{/snippet}
	</PageHeader>

	<AdminDataTable
		title="Notes de mise à jour ({data.patchNotes.length})"
		empty={data.patchNotes.length === 0}
		emptyMessage="Aucune patchnote enregistrée."
	>
		{#snippet head()}
			<tr>
				<th class="px-5 py-3.5">Titre</th>
				<th class="px-5 py-3.5">Auteur</th>
				<th class="px-5 py-3.5">Statut</th>
				<th class="px-5 py-3.5">Publié le</th>
				<th class="px-5 py-3.5 text-right">Actions</th>
			</tr>
		{/snippet}

		{#snippet body()}
			{#each data.patchNotes as note (note.id)}
				<tr class="hover:bg-slate-800/30">
					<td class="px-5 py-3.5">
						<p class="font-medium text-white">{note.title}</p>
						<p class="text-xs text-slate-400 truncate max-w-md">{note.content}</p>
					</td>
					<td class="px-5 py-3.5 text-xs text-slate-300">
						{note.createdBy?.userName || 'Système'}
					</td>
					<td class="px-5 py-3.5">
						<AdminStatusBadge status={note.isPublished ? 'PUBLISHED' : 'DRAFT'} />
					</td>
					<td class="px-5 py-3.5 text-xs text-slate-400 whitespace-nowrap">
						{formatDate(note.publishedAt)}
					</td>
					<td class="px-5 py-3.5 text-right whitespace-nowrap">
						<div class="inline-flex items-center gap-2">
							{#if canEdit}
								<button
									type="button"
									onclick={() => openEdit(note)}
									class="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium"
								>
									Éditer
								</button>
							{/if}
							{#if canDelete}
								<button
									type="button"
									onclick={() => (deleteTarget = { id: note.id, title: note.title })}
									class="px-3 py-1.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 text-xs font-medium"
								>
									Supprimer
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
	bind:open={modalOpen}
	title={editingId ? 'Modifier la patchnote' : 'Nouvelle patchnote'}
	maxWidth="max-w-xl"
	onclose={() => (modalOpen = false)}
>
	<form onsubmit={saveNote} class="space-y-4">
		<div>
			<label for="pn-title" class="block text-xs font-medium text-slate-400 mb-1.5">Titre</label>
			<input
				id="pn-title"
				type="text"
				required
				bind:value={title}
				class="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white"
			/>
		</div>
		<div>
			<label for="pn-content" class="block text-xs font-medium text-slate-400 mb-1.5">Contenu (Markdown)</label>
			<textarea
				id="pn-content"
				rows="6"
				required
				bind:value={content}
				class="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white font-mono"
			></textarea>
		</div>
		{#if canPublish}
			<div class="space-y-2">
				<label class="flex items-center gap-2 text-sm text-slate-300 cursor-pointer">
					<input type="checkbox" bind:checked={isPublished} class="rounded" />
					Publier immédiatement
				</label>
				<label class="flex items-center gap-2 text-sm text-slate-300 cursor-pointer">
					<input type="checkbox" bind:checked={notifyEveryone} class="rounded" />
					Notifier Discord (@everyone)
				</label>
			</div>
		{/if}
		<div class="flex justify-end gap-2 pt-2">
			<button
				type="button"
				onclick={() => (modalOpen = false)}
				class="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 text-sm"
			>
				Annuler
			</button>
			<button
				type="submit"
				disabled={saving}
				class="px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-sm font-semibold disabled:opacity-50"
			>
				{saving ? 'Enregistrement...' : 'Enregistrer'}
			</button>
		</div>
	</form>
</Modal>

<AdminConfirmModal
	open={deleteTarget !== null}
	title="Supprimer la patchnote ?"
	message={deleteTarget ? `Supprimer "${deleteTarget.title}" ?` : ''}
	confirmLabel="Supprimer"
	loading={deleting}
	onconfirm={confirmDelete}
	oncancel={() => (deleteTarget = null)}
/>

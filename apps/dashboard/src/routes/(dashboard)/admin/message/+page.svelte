<script lang="ts">
	import { onMount } from 'svelte';
	import PageHeader from '$lib/components/PageHeader.svelte';
	import Modal from '$lib/components/Modal.svelte';
	import AdminDataTable from '$lib/components/admin/AdminDataTable.svelte';
	import AdminStatusBadge from '$lib/components/admin/AdminStatusBadge.svelte';
	import AdminConfirmModal from '$lib/components/admin/AdminConfirmModal.svelte';
	import { toast } from '$lib/stores/toast.svelte';

	let { data } = $props();

	interface AnnouncementItem {
		id: string;
		level: string;
		text: string;
		dismissible: boolean;
		startAt: string | null;
		endAt: string | null;
		global: boolean;
		displayType: string;
		platform: string;
		createdAt: string;
		targetUserIds: string[];
		targetRoles: string[];
	}

	let messages = $state<AnnouncementItem[]>([]);
	let loading = $state(true);

	let modalOpen = $state(false);
	let editingId = $state<string | undefined>(undefined);
	let text = $state('');
	let level = $state('info');
	let displayType = $state('banner');
	let platform = $state('all');
	let global = $state(true);
	let dismissible = $state(true);
	let startAt = $state('');
	let endAt = $state('');
	let targetRoles = $state<string[]>([]);
	let saving = $state(false);

	let deleteTarget = $state<AnnouncementItem | null>(null);
	let deleting = $state(false);

	async function fetchMessages() {
		loading = true;
		try {
			const res = await fetch('/admin/message/api');
			if (!res.ok) throw new Error();
			const json = await res.json();
			messages = json.messages || [];
		} catch {
			toast.show('Impossible de charger les annonces', 'error');
		} finally {
			loading = false;
		}
	}

	onMount(() => {
		fetchMessages();
	});

	function openCreate() {
		editingId = undefined;
		text = '';
		level = 'info';
		displayType = 'banner';
		platform = 'all';
		global = true;
		dismissible = true;
		startAt = '';
		endAt = '';
		targetRoles = [];
		modalOpen = true;
	}

	function openEdit(m: AnnouncementItem) {
		editingId = m.id;
		text = m.text;
		level = m.level;
		displayType = m.displayType;
		platform = m.platform;
		global = m.global;
		dismissible = m.dismissible;
		startAt = m.startAt ? m.startAt.slice(0, 16) : '';
		endAt = m.endAt ? m.endAt.slice(0, 16) : '';
		targetRoles = [...(m.targetRoles || [])];
		modalOpen = true;
	}

	function toggleRole(roleId: string) {
		if (targetRoles.includes(roleId)) {
			targetRoles = targetRoles.filter((id) => id !== roleId);
		} else {
			targetRoles = [...targetRoles, roleId];
		}
	}

	async function saveAnnouncement(e: SubmitEvent) {
		e.preventDefault();
		if (!text.trim()) return;
		saving = true;
		try {
			const res = await fetch('/admin/message/api', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					id: editingId,
					text: text.trim(),
					level,
					displayType,
					platform,
					global,
					dismissible,
					startAt: startAt || undefined,
					endAt: endAt || undefined,
					targetRoles: global ? [] : targetRoles
				})
			});
			if (res.ok) {
				toast.show(editingId ? 'Annonce mise à jour' : 'Annonce créée', 'success');
				modalOpen = false;
				await fetchMessages();
			} else {
				const err = await res.json().catch(() => ({}));
				toast.show(err.error || 'Erreur lors de la sauvegarde', 'error');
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
			const res = await fetch(`/admin/message/api?id=${encodeURIComponent(deleteTarget.id)}`, {
				method: 'DELETE'
			});
			if (res.ok) {
				toast.show('Annonce supprimée', 'success');
				deleteTarget = null;
				await fetchMessages();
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
	<title>Annonces — Admin Plinkk</title>
</svelte:head>

<div class="space-y-6">
	<PageHeader
		title="Annonces"
		subtitle="Diffusez des bannières, popups ou notifications aux utilisateurs."
	>
		{#snippet actions()}
			<button
				type="button"
				onclick={openCreate}
				class="px-4 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-sm font-semibold"
			>
				+ Nouvelle annonce
			</button>
		{/snippet}
	</PageHeader>

	<AdminDataTable
		title="Annonces actives et planifiées"
		{loading}
		empty={messages.length === 0}
		emptyMessage="Aucune annonce."
	>
		{#snippet head()}
			<tr>
				<th class="px-5 py-3.5">Message</th>
				<th class="px-5 py-3.5">Niveau</th>
				<th class="px-5 py-3.5">Type / Plateforme</th>
				<th class="px-5 py-3.5">Cible</th>
				<th class="px-5 py-3.5 text-right">Actions</th>
			</tr>
		{/snippet}

		{#snippet body()}
			{#each messages as m (m.id)}
				<tr class="hover:bg-slate-800/30">
					<td class="px-5 py-3.5 max-w-md">
						<p class="text-sm text-white truncate">{m.text}</p>
					</td>
					<td class="px-5 py-3.5">
						<AdminStatusBadge status={m.level.toUpperCase()} label={m.level} />
					</td>
					<td class="px-5 py-3.5 text-xs text-slate-300 whitespace-nowrap">
						{m.displayType} • {m.platform}
					</td>
					<td class="px-5 py-3.5 text-xs text-slate-300">
						{m.global ? 'Tous' : `${m.targetRoles.length} rôle(s)`}
					</td>
					<td class="px-5 py-3.5 text-right whitespace-nowrap">
						<div class="inline-flex items-center gap-2">
							<button
								type="button"
								onclick={() => openEdit(m)}
								class="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium"
							>
								Éditer
							</button>
							<button
								type="button"
								onclick={() => (deleteTarget = m)}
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

<Modal
	bind:open={modalOpen}
	title={editingId ? "Modifier l'annonce" : 'Nouvelle annonce'}
	maxWidth="max-w-xl"
	onclose={() => (modalOpen = false)}
>
	<form onsubmit={saveAnnouncement} class="space-y-4">
		<div>
			<label for="ann-text" class="block text-xs font-medium text-slate-400 mb-1.5">Contenu</label>
			<textarea
				id="ann-text"
				rows="3"
				required
				bind:value={text}
				class="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white"
			></textarea>
		</div>

		<div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
			<div>
				<label for="ann-level" class="block text-xs font-medium text-slate-400 mb-1">Niveau</label>
				<select
					id="ann-level"
					bind:value={level}
					class="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white"
				>
					<option value="info">Info</option>
					<option value="warning">Attention</option>
					<option value="error">Erreur / Critique</option>
					<option value="success">Succès</option>
				</select>
			</div>
			<div>
				<label for="ann-type" class="block text-xs font-medium text-slate-400 mb-1">Affichage</label>
				<select
					id="ann-type"
					bind:value={displayType}
					class="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white"
				>
					<option value="banner">Bannière</option>
					<option value="notification">Notification</option>
					<option value="popup">Popup</option>
				</select>
			</div>
			<div>
				<label for="ann-plat" class="block text-xs font-medium text-slate-400 mb-1">Plateforme</label>
				<select
					id="ann-plat"
					bind:value={platform}
					class="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white"
				>
					<option value="all">Toutes</option>
					<option value="dashboard">Dashboard</option>
					<option value="public">Pages publiques</option>
				</select>
			</div>
		</div>

		<div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
			<div>
				<label for="ann-start" class="block text-xs font-medium text-slate-400 mb-1">Début (optionnel)</label>
				<input
					id="ann-start"
					type="datetime-local"
					bind:value={startAt}
					class="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white"
				/>
			</div>
			<div>
				<label for="ann-end" class="block text-xs font-medium text-slate-400 mb-1">Fin (optionnel)</label>
				<input
					id="ann-end"
					type="datetime-local"
					bind:value={endAt}
					class="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white"
				/>
			</div>
		</div>

		<div class="flex flex-wrap gap-4 text-sm text-slate-300">
			<label class="flex items-center gap-2 cursor-pointer">
				<input type="checkbox" bind:checked={global} class="rounded" />
				Annonce globale
			</label>
			<label class="flex items-center gap-2 cursor-pointer">
				<input type="checkbox" bind:checked={dismissible} class="rounded" />
				Fermable par l'utilisateur
			</label>
		</div>

		{#if !global}
			<div class="bg-slate-950 border border-slate-800 rounded-2xl p-3 space-y-2">
				<p class="text-xs font-medium text-slate-400">Rôles ciblés</p>
				<div class="flex flex-wrap gap-2">
					{#each data.roles as r (r.id)}
						<button
							type="button"
							onclick={() => toggleRole(r.id)}
							class="px-2.5 py-1 rounded-lg text-xs border transition-colors {targetRoles.includes(r.id)
								? 'bg-violet-600/20 text-violet-300 border-violet-500/40'
								: 'bg-slate-900 text-slate-400 border-slate-800'}"
						>
							{r.name}
						</button>
					{/each}
				</div>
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
	title="Supprimer l'annonce ?"
	message="Voulez-vous vraiment supprimer cette annonce ?"
	confirmLabel="Supprimer"
	loading={deleting}
	onconfirm={confirmDelete}
	oncancel={() => (deleteTarget = null)}
/>

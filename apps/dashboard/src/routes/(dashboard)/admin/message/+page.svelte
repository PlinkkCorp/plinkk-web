<script lang="ts">
	import { onMount } from 'svelte';
	import PageHeader from '$lib/components/PageHeader.svelte';
	import {
		Button,
		FormInput,
		FormSelect,
		FormTextarea,
		Modal,
		ToggleSwitch
	} from '@kotbo/ui';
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

<div class="space-y-6 min-w-0">
	<PageHeader
		title="Annonces"
		subtitle="Diffusez des bannières, popups ou notifications aux utilisateurs."
	>
		{#snippet actions()}
			<Button variant="primary" size="sm" icon="plus" onclick={openCreate}>
				Nouvelle annonce
			</Button>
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
							<Button variant="secondary" size="sm" onclick={() => openEdit(m)}>
								Éditer
							</Button>
							<Button variant="danger" size="sm" onclick={() => (deleteTarget = m)}>
								Supprimer
							</Button>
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
	size="lg"
	onClose={() => (modalOpen = false)}
>
	<form onsubmit={saveAnnouncement} class="space-y-4">
		<div>
			<label for="ann-text" class="block text-xs font-medium text-slate-400 mb-1.5">Contenu</label>
			<FormTextarea id="ann-text" rows={3} bind:value={text} />
		</div>

		<div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
			<div>
				<label for="ann-level" class="block text-xs font-medium text-slate-400 mb-1">Niveau</label>
				<FormSelect id="ann-level" bind:value={level}>
					<option value="info">Info</option>
					<option value="warning">Attention</option>
					<option value="error">Erreur / Critique</option>
					<option value="success">Succès</option>
				</FormSelect>
			</div>
			<div>
				<label for="ann-type" class="block text-xs font-medium text-slate-400 mb-1">Affichage</label>
				<FormSelect id="ann-type" bind:value={displayType}>
					<option value="banner">Bannière</option>
					<option value="notification">Notification</option>
					<option value="popup">Popup</option>
				</FormSelect>
			</div>
			<div>
				<label for="ann-plat" class="block text-xs font-medium text-slate-400 mb-1">Plateforme</label>
				<FormSelect id="ann-plat" bind:value={platform}>
					<option value="all">Toutes</option>
					<option value="dashboard">Dashboard</option>
					<option value="public">Pages publiques</option>
				</FormSelect>
			</div>
		</div>

		<div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
			<div>
				<label for="ann-start" class="block text-xs font-medium text-slate-400 mb-1">Début (optionnel)</label>
				<FormInput id="ann-start" type="datetime-local" bind:value={startAt} />
			</div>
			<div>
				<label for="ann-end" class="block text-xs font-medium text-slate-400 mb-1">Fin (optionnel)</label>
				<FormInput id="ann-end" type="datetime-local" bind:value={endAt} />
			</div>
		</div>

		<div class="flex flex-wrap gap-4 text-sm text-slate-300">
			<label class="flex items-center gap-2 cursor-pointer">
				<ToggleSwitch checked={global} onToggle={(v) => (global = v)} size="sm" ariaLabel="Annonce globale" />
				Annonce globale
			</label>
			<label class="flex items-center gap-2 cursor-pointer">
				<ToggleSwitch checked={dismissible} onToggle={(v) => (dismissible = v)} size="sm" ariaLabel="Fermable par l'utilisateur" />
				Fermable par l'utilisateur
			</label>
		</div>

		{#if !global}
			<div class="bg-slate-950 border border-slate-800 rounded-2xl p-3 space-y-2">
				<p class="text-xs font-medium text-slate-400">Rôles ciblés</p>
				<div class="flex flex-wrap gap-2">
					{#each data.roles as r (r.id)}
						<Button
							variant={targetRoles.includes(r.id) ? 'primary' : 'secondary'}
							size="sm"
							onclick={() => toggleRole(r.id)}
						>
							{r.name}
						</Button>
					{/each}
				</div>
			</div>
		{/if}

		<div class="flex justify-end gap-2 pt-2">
			<Button variant="secondary" onclick={() => (modalOpen = false)}>
				Annuler
			</Button>
			<Button type="submit" variant="primary" loading={saving}>
				{saving ? 'Enregistrement...' : 'Enregistrer'}
			</Button>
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

<script lang="ts">
	import { invalidateAll } from '$app/navigation';
	import PageHeader from '$lib/components/PageHeader.svelte';
	import Modal from '$lib/components/Modal.svelte';
	import AdminStatusBadge from '$lib/components/admin/AdminStatusBadge.svelte';
	import AdminConfirmModal from '$lib/components/admin/AdminConfirmModal.svelte';
	import { toast } from '$lib/stores/toast.svelte';

	let { data } = $props();

	let selectedRoleId = $state<string>(data.roles[0]?.id || '');
	const selectedRole = $derived(
		data.roles.find((r) => r.id === selectedRoleId) ?? data.roles[0] ?? null
	);

	// Role edit state
	let rolePerms = $state<Set<string>>(new Set());
	let isStaff = $state(false);
	let priority = $state(0);
	let color = $state('#8b5cf6');
	let maxPlinkks = $state(1);
	let maxThemes = $state(0);
	let maxRedirects = $state(5);
	let saving = $state(false);

	// Create role modal
	let createOpen = $state(false);
	let newName = $state('');
	let creating = $state(false);

	// Delete role
	let deleteTarget = $state<{ id: string; name: string } | null>(null);
	let deleting = $state(false);

	$effect(() => {
		if (selectedRole) {
			rolePerms = new Set(selectedRole.permissions);
			isStaff = selectedRole.isStaff;
			priority = selectedRole.priority;
			color = selectedRole.color || '#8b5cf6';
			maxPlinkks = selectedRole.maxPlinkks;
			maxThemes = selectedRole.maxThemes;
			maxRedirects = selectedRole.maxRedirects;
		}
	});

	function togglePerm(key: string) {
		const next = new Set(rolePerms);
		if (next.has(key)) next.delete(key);
		else next.add(key);
		rolePerms = next;
	}

	async function saveRole() {
		if (!selectedRole) return;
		saving = true;
		try {
			const res = await fetch(`/api/admin/roles/${encodeURIComponent(selectedRole.id)}`, {
				method: 'PATCH',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					isStaff,
					priority: Number(priority),
					color,
					maxPlinkks: Number(maxPlinkks),
					maxThemes: Number(maxThemes),
					maxRedirects: Number(maxRedirects),
					permissions: Array.from(rolePerms)
				})
			});
			if (res.ok) {
				toast.show('Rôle enregistré', 'success');
				await invalidateAll();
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

	async function createRole(e: SubmitEvent) {
		e.preventDefault();
		if (!newName.trim()) return;
		creating = true;
		try {
			const res = await fetch('/api/admin/roles', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ name: newName.trim() })
			});
			if (res.ok) {
				const created = await res.json().catch(() => null);
				toast.show('Rôle créé', 'success');
				createOpen = false;
				newName = '';
				await invalidateAll();
				if (created?.role?.id) selectedRoleId = created.role.id;
			} else {
				toast.show('Erreur lors de la création', 'error');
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
			const res = await fetch(`/api/admin/roles/${encodeURIComponent(deleteTarget.id)}`, {
				method: 'DELETE'
			});
			if (res.ok) {
				toast.show('Rôle supprimé', 'success');
				deleteTarget = null;
				await invalidateAll();
			} else {
				toast.show('Impossible de supprimer ce rôle', 'error');
			}
		} catch {
			toast.show('Erreur réseau', 'error');
		} finally {
			deleting = false;
		}
	}
</script>

<svelte:head>
	<title>Rôles & Permissions — Admin Plinkk</title>
</svelte:head>

<div class="space-y-6">
	<PageHeader title="Rôles & Permissions" subtitle="Configurez les limites et droits d'accès.">
		{#snippet actions()}
			<button
				type="button"
				onclick={() => (createOpen = true)}
				class="px-4 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-sm font-semibold"
			>
				+ Nouveau rôle
			</button>
		{/snippet}
	</PageHeader>

	<div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
		<div class="lg:col-span-4 bg-slate-900 border border-slate-800 rounded-3xl p-4 space-y-2 h-fit">
			<h2 class="px-2 py-1 text-xs font-semibold uppercase tracking-wider text-slate-400">
				Rôles ({data.roles.length})
			</h2>
			{#each data.roles as r (r.id)}
				<button
					type="button"
					onclick={() => (selectedRoleId = r.id)}
					class="w-full px-3.5 py-2.5 rounded-2xl text-left flex items-center justify-between gap-2 transition-colors {selectedRole?.id === r.id
						? 'bg-violet-600/20 border border-violet-500/30 text-white'
						: 'hover:bg-slate-800/50 text-slate-300 border border-transparent'}"
				>
					<div class="flex items-center gap-2.5 min-w-0">
						<span
							class="w-2.5 h-2.5 rounded-full shrink-0"
							style="background-color: {r.color || '#64748b'}"
						></span>
						<span class="font-medium text-sm truncate">{r.name}</span>
					</div>
					{#if r.isStaff}
						<AdminStatusBadge status="INFO" label="Staff" />
					{/if}
				</button>
			{/each}
		</div>

		<div class="lg:col-span-8 bg-slate-900 border border-slate-800 rounded-3xl p-6 space-y-6">
			{#if selectedRole}
				<div class="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-800">
					<div>
						<h2 class="text-xl font-bold text-white">{selectedRole.name}</h2>
						<p class="text-xs text-slate-400">{rolePerms.size} permission(s) active(s)</p>
					</div>
					<div class="flex items-center gap-2">
						<button
							type="button"
							onclick={() => (deleteTarget = { id: selectedRole.id, name: selectedRole.name })}
							class="px-3 py-2 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 text-xs font-semibold"
						>
							Supprimer
						</button>
						<button
							type="button"
							disabled={saving}
							onclick={saveRole}
							class="px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold disabled:opacity-50"
						>
							{saving ? 'Enregistrement...' : 'Enregistrer'}
						</button>
					</div>
				</div>

				<div class="grid grid-cols-2 sm:grid-cols-3 gap-3">
					<div>
						<label for="r-prio" class="block text-xs text-slate-400 mb-1">Priorité</label>
						<input
							id="r-prio"
							type="number"
							bind:value={priority}
							class="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white"
						/>
					</div>
					<div>
						<label for="r-color" class="block text-xs text-slate-400 mb-1">Couleur</label>
						<input
							id="r-color"
							type="color"
							bind:value={color}
							class="w-full h-10 p-1 rounded-xl bg-slate-950 border border-slate-800"
						/>
					</div>
					<div class="flex items-end pb-2">
						<label class="flex items-center gap-2 text-sm text-slate-300 cursor-pointer">
							<input type="checkbox" bind:checked={isStaff} class="rounded" />
							Rôle Staff
						</label>
					</div>
					<div>
						<label for="r-plinkks" class="block text-xs text-slate-400 mb-1">Max Plinkks</label>
						<input
							id="r-plinkks"
							type="number"
							bind:value={maxPlinkks}
							class="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white"
						/>
					</div>
					<div>
						<label for="r-themes" class="block text-xs text-slate-400 mb-1">Max Thèmes</label>
						<input
							id="r-themes"
							type="number"
							bind:value={maxThemes}
							class="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white"
						/>
					</div>
					<div>
						<label for="r-redirects" class="block text-xs text-slate-400 mb-1">Max Redirections</label>
						<input
							id="r-redirects"
							type="number"
							bind:value={maxRedirects}
							class="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white"
						/>
					</div>
				</div>

				<div class="space-y-4">
					{#each Object.entries(data.permissionsGrouped) as [category, perms] (category)}
						<div class="bg-slate-950/60 border border-slate-800 rounded-2xl p-4 space-y-2.5">
							<h3 class="text-xs font-bold uppercase tracking-wider text-slate-400">{category}</h3>
							<div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
								{#each perms as p (p.key)}
									<label class="flex items-start gap-2.5 p-2 rounded-xl hover:bg-slate-900 cursor-pointer">
										<input
											type="checkbox"
											checked={rolePerms.has(p.key)}
											onchange={() => togglePerm(p.key)}
											class="mt-0.5 rounded"
										/>
										<div class="min-w-0">
											<p class="text-xs font-mono text-white">{p.key}</p>
											{#if p.description}
												<p class="text-[11px] text-slate-400">{p.description}</p>
											{/if}
										</div>
									</label>
								{/each}
							</div>
						</div>
					{/each}
				</div>
			{/if}
		</div>
	</div>
</div>

<Modal bind:open={createOpen} title="Nouveau rôle" onclose={() => (createOpen = false)}>
	<form onsubmit={createRole} class="space-y-4">
		<div>
			<label for="new-role-name" class="block text-xs font-medium text-slate-400 mb-1.5">Nom du rôle</label>
			<input
				id="new-role-name"
				type="text"
				required
				bind:value={newName}
				placeholder="MODERATOR"
				class="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white"
			/>
		</div>
		<div class="flex justify-end gap-2">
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
	title="Supprimer le rôle ?"
	message={deleteTarget ? `Supprimer le rôle "${deleteTarget.name}" ?` : ''}
	confirmLabel="Supprimer"
	loading={deleting}
	onconfirm={confirmDelete}
	oncancel={() => (deleteTarget = null)}
/>

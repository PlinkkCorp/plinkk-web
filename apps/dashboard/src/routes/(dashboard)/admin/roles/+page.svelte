<script lang="ts">
	import { invalidateAll } from '$app/navigation';
	import PageHeader from '$lib/components/PageHeader.svelte';
	import {
		Button,
		FormColorPicker,
		FormInput,
		Modal,
		SectionCard,
		ToggleSwitch
	} from '@kotbo/ui';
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

<div class="space-y-6 min-w-0">
	<PageHeader title="Rôles & Permissions" subtitle="Configurez les limites et droits d'accès.">
		{#snippet actions()}
			<Button variant="primary" size="sm" icon="plus" onclick={() => (createOpen = true)}>
				Nouveau rôle
			</Button>
		{/snippet}
	</PageHeader>

	<div class="grid grid-cols-1 lg:grid-cols-12 gap-6 min-w-0">
		<div class="lg:col-span-4 h-fit min-w-0">
			<SectionCard title="Rôles ({data.roles.length})">
				<div class="space-y-2">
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
			</SectionCard>
		</div>

		<div class="lg:col-span-8 min-w-0">
			{#if selectedRole}
				<SectionCard title={selectedRole.name} description="{rolePerms.size} permission(s) active(s)">
					{#snippet actions()}
						<div class="flex flex-wrap items-center gap-2">
							<Button
								variant="danger"
								size="sm"
								onclick={() => (deleteTarget = { id: selectedRole.id, name: selectedRole.name })}
							>
								Supprimer
							</Button>
							<Button variant="primary" size="sm" loading={saving} onclick={saveRole}>
								{saving ? 'Enregistrement...' : 'Enregistrer'}
							</Button>
						</div>
					{/snippet}

					<div class="space-y-6">
						<div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
							<div>
								<label for="r-prio" class="block text-xs text-slate-400 mb-1">Priorité</label>
								<FormInput id="r-prio" type="number" bind:value={priority} />
							</div>
							<div>
								<span class="block text-xs text-slate-400 mb-1">Couleur</span>
								<FormColorPicker bind:value={color} />
							</div>
							<div class="flex items-end pb-2">
								<label class="flex items-center gap-2 text-sm text-slate-300 cursor-pointer">
									<ToggleSwitch checked={isStaff} onToggle={(v) => (isStaff = v)} size="sm" ariaLabel="Rôle Staff" />
									Rôle Staff
								</label>
							</div>
							<div>
								<label for="r-plinkks" class="block text-xs text-slate-400 mb-1">Max Plinkks</label>
								<FormInput id="r-plinkks" type="number" bind:value={maxPlinkks} />
							</div>
							<div>
								<label for="r-themes" class="block text-xs text-slate-400 mb-1">Max Thèmes</label>
								<FormInput id="r-themes" type="number" bind:value={maxThemes} />
							</div>
							<div>
								<label for="r-redirects" class="block text-xs text-slate-400 mb-1">Max Redirections</label>
								<FormInput id="r-redirects" type="number" bind:value={maxRedirects} />
							</div>
						</div>

						<div class="space-y-4">
							{#each Object.entries(data.permissionsGrouped) as [category, perms] (category)}
								<div class="bg-slate-950/60 border border-slate-800 rounded-2xl p-4 space-y-2.5">
									<h3 class="text-xs font-bold uppercase tracking-wider text-slate-400">{category}</h3>
									<div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
										{#each perms as p (p.key)}
											<label class="flex items-start gap-2.5 p-2 rounded-xl hover:bg-slate-900 cursor-pointer min-w-0">
												<ToggleSwitch
													checked={rolePerms.has(p.key)}
													onToggle={() => togglePerm(p.key)}
													size="sm"
													ariaLabel={p.key}
												/>
												<div class="min-w-0">
													<p class="text-xs font-mono text-white break-words">{p.key}</p>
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
					</div>
				</SectionCard>
			{/if}
		</div>
	</div>
</div>

<Modal bind:open={createOpen} title="Nouveau rôle" onClose={() => (createOpen = false)}>
	<form onsubmit={createRole} class="space-y-4">
		<div>
			<label for="new-role-name" class="block text-xs font-medium text-slate-400 mb-1.5">Nom du rôle</label>
			<FormInput id="new-role-name" type="text" required bind:value={newName} placeholder="MODERATOR" />
		</div>
		<div class="flex justify-end gap-2">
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
	title="Supprimer le rôle ?"
	message={deleteTarget ? `Supprimer le rôle "${deleteTarget.name}" ?` : ''}
	confirmLabel="Supprimer"
	loading={deleting}
	onconfirm={confirmDelete}
	oncancel={() => (deleteTarget = null)}
/>

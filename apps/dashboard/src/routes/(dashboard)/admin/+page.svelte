<script lang="ts">
	import { invalidateAll } from '$app/navigation';
	import PageHeader from '$lib/components/PageHeader.svelte';
	import {
		Button,
		FormInput,
		FormSelect,
		Modal,
		SectionCard,
		StatTile,
		ToggleSwitch
	} from '@kotbo/ui';
	import AdminDataTable from '$lib/components/admin/AdminDataTable.svelte';
	import AdminFilterBar from '$lib/components/admin/AdminFilterBar.svelte';
	import AdminPagination from '$lib/components/admin/AdminPagination.svelte';
	import AdminStatusBadge from '$lib/components/admin/AdminStatusBadge.svelte';
	import AdminConfirmModal from '$lib/components/admin/AdminConfirmModal.svelte';
	import { toast } from '$lib/stores/toast.svelte';

	let { data } = $props();

	let search = $state('');
	let roleFilter = $state('ALL');
	let badgeFilter = $state('ALL');
	let page = $state(1);
	const pageSize = 20;

	// User detail modal
	let selectedUserId = $state<string | null>(null);
	let userModalOpen = $state(false);
	let loadingUserDetail = $state(false);
	let userDetail = $state<any>(null);
	let savingAction = $state(false);

	// Edit fields inside modal
	let editUserName = $state('');
	let editEmail = $state('');
	let editPublicEmail = $state('');
	let editRoleId = $state('');
	let editVerified = $state(false);
	let editPartner = $state(false);
	let editPremium = $state(false);
	let banReason = $state('');
	let banMinutes = $state('');

	// Confirm delete user
	let deleteUserTarget = $state<{ id: string; userName: string } | null>(null);
	let deletingUser = $state(false);

	const perms = $derived(new Set(data.permissions));
	const canManageUsers = $derived(perms.has('MANAGE_USERS'));

	const filteredUsers = $derived.by(() => {
		const q = search.trim().toLowerCase();
		return data.users.filter((u) => {
			if (q) {
				const matchName = u.userName.toLowerCase().includes(q);
				const matchEmail = u.email.toLowerCase().includes(q);
				const matchId = u.id.toLowerCase().includes(q);
				const matchPlinkk = u.plinkks?.some((p) => p.slug.toLowerCase().includes(q));
				if (!matchName && !matchEmail && !matchId && !matchPlinkk) return false;
			}
			if (roleFilter !== 'ALL' && (u.role?.id || '') !== roleFilter) return false;
			if (badgeFilter === 'PREMIUM' && !u.isPremium) return false;
			if (badgeFilter === 'PARTNER' && !u.isPartner) return false;
			if (badgeFilter === 'VERIFIED' && !u.isVerified) return false;
			return true;
		});
	});

	const totalPages = $derived(Math.max(1, Math.ceil(filteredUsers.length / pageSize)));
	const safePage = $derived(Math.min(page, totalPages));
	const pagedUsers = $derived(
		filteredUsers.slice((safePage - 1) * pageSize, safePage * pageSize)
	);

	$effect(() => {
		if (data.openUser && !userModalOpen && !selectedUserId) {
			openUserModal(data.openUser);
		}
	});

	async function openUserModal(userId: string) {
		selectedUserId = userId;
		userModalOpen = true;
		loadingUserDetail = true;
		userDetail = null;
		try {
			const res = await fetch(`/admin/users/${encodeURIComponent(userId)}?modal=true`, {
				headers: { Accept: 'application/json' }
			});
			if (!res.ok) {
				toast.show('Impossible de charger les détails utilisateur', 'error');
				userModalOpen = false;
				return;
			}
			const json = await res.json();
			userDetail = json;
			editUserName = json.targetUser.userName || '';
			editEmail = json.targetUser.email || '';
			editPublicEmail = json.targetUser.publicEmail || '';
			editRoleId = json.targetUser.roleId || json.targetUser.role?.id || '';
			editVerified = !!json.targetUser.isVerified;
			editPartner = !!json.targetUser.isPartner;
			editPremium = !!json.targetUser.isPremium;
			banReason = '';
			banMinutes = '';
		} catch {
			toast.show('Erreur réseau', 'error');
			userModalOpen = false;
		} finally {
			loadingUserDetail = false;
		}
	}

	async function postUserAction(path: string, body?: unknown, method = 'POST') {
		if (!selectedUserId) return null;
		savingAction = true;
		try {
			const res = await fetch(`/admin/users/${encodeURIComponent(selectedUserId)}${path}`, {
				method,
				headers: body !== undefined ? { 'Content-Type': 'application/json' } : undefined,
				body: body !== undefined ? JSON.stringify(body) : undefined
			});
			const json = await res.json().catch(() => ({}));
			if (!res.ok) {
				toast.show(json.error || json.message || 'Erreur lors de la mise à jour', 'error');
				return null;
			}
			return json;
		} catch {
			toast.show('Erreur réseau', 'error');
			return null;
		} finally {
			savingAction = false;
		}
	}

	async function saveProfile() {
		const res = await postUserAction('/update-profile', {
			userName: editUserName,
			email: editEmail,
			publicEmail: editPublicEmail || null
		});
		if (res) {
			toast.show('Profil mis à jour', 'success');
			await invalidateAll();
			if (selectedUserId) await openUserModal(selectedUserId);
		}
	}

	async function saveRole() {
		const res = await postUserAction('/role', { roleId: editRoleId || null });
		if (res) {
			toast.show('Rôle mis à jour', 'success');
			await invalidateAll();
			if (selectedUserId) await openUserModal(selectedUserId);
		}
	}

	async function saveBadges() {
		const res = await postUserAction('/badges', {
			isVerified: editVerified,
			isPartner: editPartner,
			isPremium: editPremium
		});
		if (res) {
			toast.show('Badges mis à jour', 'success');
			await invalidateAll();
			if (selectedUserId) await openUserModal(selectedUserId);
		}
	}

	async function disable2FA() {
		const res = await postUserAction('/2fa/disable', {});
		if (res) {
			toast.show('2FA désactivée', 'success');
			if (selectedUserId) await openUserModal(selectedUserId);
		}
	}

	async function forcePasswordReset() {
		const res = await postUserAction('/force-password-reset', {});
		if (res) {
			toast.show('Réinitialisation de mot de passe forcée', 'success');
		}
	}

	async function banUserEmail() {
		const mins = banMinutes.trim() ? Number(banMinutes) : null;
		const res = await postUserAction('/ban-email', {
			reason: banReason.trim() || undefined,
			time: mins !== null && !Number.isNaN(mins) ? mins : undefined
		});
		if (res) {
			toast.show('Email banni', 'success');
			await invalidateAll();
			if (selectedUserId) await openUserModal(selectedUserId);
		}
	}

	async function unbanUserEmail() {
		const res = await postUserAction('/ban-email', undefined, 'DELETE');
		if (res) {
			toast.show('Bannissement révoqué', 'success');
			await invalidateAll();
			if (selectedUserId) await openUserModal(selectedUserId);
		}
	}

	async function impersonateUser() {
		const res = await postUserAction('/impersonate', {});
		if (res) {
			toast.show('Connexion en tant que cet utilisateur...', 'success');
			window.location.href = '/';
		}
	}

	async function togglePlinkkActive(plinkkId: string, currentActive: boolean) {
		try {
			const res = await fetch(`/admin/plinkks/${encodeURIComponent(plinkkId)}/active`, {
				method: 'PATCH',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ isActive: !currentActive })
			});
			if (res.ok) {
				toast.show(!currentActive ? 'Plinkk activé' : 'Plinkk désactivé', 'success');
				if (selectedUserId) await openUserModal(selectedUserId);
			} else {
				toast.show('Impossible de modifier le Plinkk', 'error');
			}
		} catch {
			toast.show('Erreur réseau', 'error');
		}
	}

	async function confirmDeleteUser() {
		if (!deleteUserTarget) return;
		deletingUser = true;
		try {
			const res = await fetch(`/admin/users/${encodeURIComponent(deleteUserTarget.id)}`, {
				method: 'DELETE'
			});
			if (res.ok) {
				toast.show('Utilisateur supprimé', 'success');
				deleteUserTarget = null;
				userModalOpen = false;
				await invalidateAll();
			} else {
				const err = await res.json().catch(() => ({}));
				toast.show(err.error || 'Erreur lors de la suppression', 'error');
			}
		} catch {
			toast.show('Erreur réseau', 'error');
		} finally {
			deletingUser = false;
		}
	}

	function formatDate(iso: string | null) {
		if (!iso) return '—';
		return new Date(iso).toLocaleDateString('fr-FR', { dateStyle: 'medium' });
	}
</script>

<svelte:head>
	<title>Administration — Plinkk</title>
</svelte:head>

<div class="space-y-8 min-w-0">
	<PageHeader
		title="Administration"
		subtitle="Vue d'ensemble de la plateforme et gestion des utilisateurs."
	/>

	<div class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
		<StatTile icon="users" variant="primary" label="Utilisateurs" value={data.totals.totalUsers} />
		<StatTile icon="globe" variant="success" label="Profils publics" value={data.totals.totalPublic} />
		<StatTile icon="palette" variant="warning" label="Thèmes en attente" value={data.pendingThemes.length} />
		<StatTile icon="bug" variant="danger" label="Bug reports ouverts" value={data.pendingBugReports.length} />
	</div>

	{#if data.pendingThemes.length > 0 || data.pendingBugReports.length > 0}
		<div class="grid grid-cols-1 lg:grid-cols-2 gap-6 min-w-0">
			{#if data.pendingThemes.length > 0}
				<div class="min-w-0">
					<SectionCard title="Thèmes en attente" icon="palette">
						{#snippet actions()}
							<Button href="/admin/themes" variant="ghost" size="sm">Tout voir →</Button>
						{/snippet}
						<div class="divide-y divide-slate-800">
							{#each data.pendingThemes.slice(0, 5) as theme (theme.id)}
								<div class="py-3 flex items-center justify-between gap-3">
									<div class="min-w-0 flex-1">
										<p class="text-sm font-medium text-white truncate">{theme.name}</p>
										<p class="text-xs text-slate-400 truncate">
											Mis à jour le {formatDate(theme.updatedAt)}
										</p>
									</div>
									<div class="shrink-0">
										<Button href="/admin/themes/{theme.id}" variant="secondary" size="sm">
											Aperçu
										</Button>
									</div>
								</div>
							{/each}
						</div>
					</SectionCard>
				</div>
			{/if}

			{#if data.pendingBugReports.length > 0}
				<div class="min-w-0">
					<SectionCard title="Bug reports récents" icon="bug">
						{#snippet actions()}
							<Button href="/admin/bug-reports" variant="ghost" size="sm">Tout voir →</Button>
						{/snippet}
						<div class="divide-y divide-slate-800">
							{#each data.pendingBugReports as report (report.id)}
								<div class="py-3 flex items-center justify-between gap-3">
									<div class="min-w-0 flex-1">
										<p class="text-sm font-medium text-white truncate">{report.message}</p>
										<p class="text-xs text-slate-400 truncate">
											{report.user?.userName || 'Anonyme'} • {formatDate(report.createdAt)}
										</p>
									</div>
									<div class="shrink-0">
										<AdminStatusBadge status={report.status} />
									</div>
								</div>
							{/each}
						</div>
					</SectionCard>
				</div>
			{/if}
		</div>
	{/if}

	<div class="space-y-4 min-w-0">
		<AdminFilterBar
			bind:search
			searchPlaceholder="Rechercher par pseudo, email, slug ou ID..."
			onSearchSubmit={() => (page = 1)}
		>
			{#snippet filters()}
				<FormSelect
					bind:value={roleFilter}
					onchange={() => (page = 1)}
					ariaLabel="Filtrer par rôle"
				>
					<option value="ALL">Tous les rôles</option>
					{#each data.roles as role (role.id)}
						<option value={role.id}>{role.name}</option>
					{/each}
				</FormSelect>

				<FormSelect
					bind:value={badgeFilter}
					onchange={() => (page = 1)}
					ariaLabel="Filtrer par statut"
				>
					<option value="ALL">Tous les statuts</option>
					<option value="PREMIUM">Premium</option>
					<option value="PARTNER">Partenaire</option>
					<option value="VERIFIED">Vérifié</option>
				</FormSelect>
			{/snippet}
		</AdminFilterBar>

		<AdminDataTable
			title="Utilisateurs"
			subtitle="{filteredUsers.length} utilisateur(s) correspondant(s)"
			empty={pagedUsers.length === 0}
			emptyMessage="Aucun utilisateur trouvé."
		>
			{#snippet head()}
				<tr>
					<th class="px-5 py-3.5">Utilisateur</th>
					<th class="px-5 py-3.5">Rôle</th>
					<th class="px-5 py-3.5">Badges</th>
					<th class="px-5 py-3.5">Plinkks</th>
					<th class="px-5 py-3.5">Inscription</th>
					<th class="px-5 py-3.5 text-right">Actions</th>
				</tr>
			{/snippet}

			{#snippet body()}
				{#each pagedUsers as u (u.id)}
					<tr class="hover:bg-slate-800/30 transition-colors">
						<td class="px-5 py-3.5">
							<div class="min-w-0">
								<p class="font-medium text-white truncate max-w-[200px]">{u.userName}</p>
								<p class="text-xs text-slate-400 truncate max-w-[220px]">{u.email}</p>
							</div>
						</td>
						<td class="px-5 py-3.5">
							<span class="px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-800 text-slate-200 border border-slate-700 whitespace-nowrap">
								{u.role?.name || 'USER'}
							</span>
						</td>
						<td class="px-5 py-3.5">
							<div class="flex flex-wrap items-center gap-1.5">
								{#if u.isVerified}
									<AdminStatusBadge status="ACTIVE" label="Vérifié" />
								{/if}
								{#if u.isPremium}
									<AdminStatusBadge status="INFO" label="Premium" />
								{/if}
								{#if u.isPartner}
									<AdminStatusBadge status="APPROVED" label="Partenaire" />
								{/if}
								{#if !u.isVerified && !u.isPremium && !u.isPartner}
									<span class="text-xs text-slate-500">—</span>
								{/if}
							</div>
						</td>
						<td class="px-5 py-3.5 text-slate-300 text-xs">
							{u.plinkks?.length || 0}
						</td>
						<td class="px-5 py-3.5 text-slate-400 text-xs whitespace-nowrap">
							{formatDate(u.createdAt)}
						</td>
						<td class="px-5 py-3.5 text-right whitespace-nowrap">
							{#if canManageUsers}
								<Button variant="secondary" size="sm" onclick={() => openUserModal(u.id)}>
									Gérer
								</Button>
							{/if}
						</td>
					</tr>
				{/each}
			{/snippet}

			{#snippet footer()}
				<AdminPagination
					page={safePage}
					{totalPages}
					total={filteredUsers.length}
					label="utilisateurs"
					onPageChange={(next) => (page = next)}
				/>
			{/snippet}
		</AdminDataTable>
	</div>
</div>

<Modal
	bind:open={userModalOpen}
	title={userDetail ? `Gestion : ${userDetail.targetUser.userName}` : 'Chargement...'}
	subtitle={userDetail ? userDetail.targetUser.email : ''}
	size="xl"
	onClose={() => {
		userModalOpen = false;
		selectedUserId = null;
	}}
>
	{#if loadingUserDetail}
		<div class="py-10 text-center text-slate-400 text-sm">Chargement des détails...</div>
	{:else if userDetail}
		<div class="space-y-6">
			<div class="grid grid-cols-2 sm:grid-cols-4 gap-3">
				<StatTile icon="award" variant="primary" label="Rang" value="#{userDetail.stats.rank}" />
				<StatTile icon="eye" variant="neutral" label="Vues totales" value={userDetail.stats.totalViews} />
				<StatTile icon="mouse-pointer-click" variant="success" label="Clics / CTR" value="{userDetail.stats.totalLinkClicks} ({userDetail.stats.ctr})" />
				<StatTile icon="monitor" variant="neutral" label="Sessions" value={userDetail.stats.sessionCount} />
			</div>

			<SectionCard title="Profil">
				<div class="space-y-3">
					<div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
						<FormInput type="text" bind:value={editUserName} placeholder="Pseudo" ariaLabel="Pseudo" />
						<FormInput type="email" bind:value={editEmail} placeholder="Email" ariaLabel="Email" />
						<FormInput type="email" bind:value={editPublicEmail} placeholder="Email public" ariaLabel="Email public" />
					</div>
					<Button variant="primary" size="sm" disabled={savingAction} onclick={saveProfile}>
						Enregistrer le profil
					</Button>
				</div>
			</SectionCard>

			<div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
				<SectionCard title="Rôle">
					<div class="flex flex-col sm:flex-row sm:items-center gap-2">
						<div class="flex-1 min-w-0">
							<FormSelect bind:value={editRoleId} ariaLabel="Rôle">
								{#each userDetail.roles as r (r.id)}
									<option value={r.id}>{r.name}</option>
								{/each}
							</FormSelect>
						</div>
						<Button variant="secondary" size="sm" disabled={savingAction} onclick={saveRole}>
							Appliquer
						</Button>
					</div>
				</SectionCard>

				<SectionCard title="Badges">
					<div class="space-y-3">
						<div class="flex flex-wrap gap-4 text-xs text-slate-300">
							<label class="flex items-center gap-2 cursor-pointer">
								<ToggleSwitch checked={editVerified} onToggle={(v) => (editVerified = v)} size="sm" ariaLabel="Vérifié" />
								Vérifié
							</label>
							<label class="flex items-center gap-2 cursor-pointer">
								<ToggleSwitch checked={editPartner} onToggle={(v) => (editPartner = v)} size="sm" ariaLabel="Partenaire" />
								Partenaire
							</label>
							<label class="flex items-center gap-2 cursor-pointer">
								<ToggleSwitch checked={editPremium} onToggle={(v) => (editPremium = v)} size="sm" ariaLabel="Premium" />
								Premium
							</label>
						</div>
						<Button variant="secondary" size="sm" disabled={savingAction} onclick={saveBadges}>
							Mettre à jour les badges
						</Button>
					</div>
				</SectionCard>
			</div>

			{#if userDetail.plinkks?.length > 0}
				<SectionCard title="Plinkks ({userDetail.plinkks.length})">
					<div class="divide-y divide-slate-800">
						{#each userDetail.plinkks as p (p.id)}
							<div class="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-3 text-xs">
								<div class="min-w-0 flex-1">
									<span class="font-medium text-white">{p.name}</span>
									<span class="text-slate-400 ml-2">/{p.slug}</span>
									<span class="text-slate-500 ml-2">({p.views} vues)</span>
								</div>
								<div class="shrink-0">
									<Button
										variant={p.isActive ? 'secondary' : 'danger'}
										size="sm"
										onclick={() => togglePlinkkActive(p.id, p.isActive)}
									>
										{p.isActive ? 'Actif' : 'Désactivé'}
									</Button>
								</div>
							</div>
						{/each}
					</div>
				</SectionCard>
			{/if}

			<SectionCard title="Sécurité & Modération">
				<div class="space-y-3">
					<div class="flex flex-wrap gap-2">
						<Button variant="secondary" size="sm" disabled={savingAction} onclick={disable2FA}>
							Désactiver 2FA
						</Button>
						<Button variant="secondary" size="sm" disabled={savingAction} onclick={forcePasswordReset}>
							Forcer reset MDP
						</Button>
						<Button variant="ghost" size="sm" disabled={savingAction} onclick={impersonateUser}>
							Impersonate
						</Button>
						<Button
							variant="danger"
							size="sm"
							disabled={savingAction}
							onclick={() =>
								(deleteUserTarget = {
									id: userDetail.targetUser.id,
									userName: userDetail.targetUser.userName
								})}
						>
							Supprimer le compte
						</Button>
					</div>

					<div class="pt-3 border-t border-slate-800 flex flex-col sm:flex-row gap-2">
						{#if userDetail.banInfo}
							<Button variant="primary" size="sm" disabled={savingAction} onclick={unbanUserEmail}>
								Révoquer le bannissement email
							</Button>
						{:else}
							<div class="flex-1 min-w-0">
								<FormInput type="text" bind:value={banReason} placeholder="Raison du ban" ariaLabel="Raison du ban" />
							</div>
							<div class="w-full sm:w-44">
								<FormInput type="number" bind:value={banMinutes} placeholder="Durée (min, vide = perm)" ariaLabel="Durée en minutes" />
							</div>
							<Button variant="danger" size="sm" disabled={savingAction} onclick={banUserEmail}>
								Bannir l'email
							</Button>
						{/if}
					</div>
				</div>
			</SectionCard>
		</div>
	{/if}
</Modal>

<AdminConfirmModal
	open={deleteUserTarget !== null}
	title="Supprimer l'utilisateur ?"
	message={deleteUserTarget
		? `Voulez-vous vraiment supprimer définitivement le compte ${deleteUserTarget.userName} ? Cette action est irréversible.`
		: ''}
	confirmLabel="Supprimer"
	loading={deletingUser}
	onconfirm={confirmDeleteUser}
	oncancel={() => (deleteUserTarget = null)}
/>

<script lang="ts">
	import { invalidateAll } from '$app/navigation';
	import PageHeader from '$lib/components/PageHeader.svelte';
	import StatCard from '$lib/components/StatCard.svelte';
	import Modal from '$lib/components/Modal.svelte';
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

<div class="space-y-8">
	<PageHeader
		title="Administration"
		subtitle="Vue d'ensemble de la plateforme et gestion des utilisateurs."
	/>

	<div class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
		<StatCard label="Utilisateurs" value={data.totals.totalUsers} subtext="Comptes actifs (hors bannis)" />
		<StatCard
			label="Profils publics"
			value={data.totals.totalPublic}
			iconBg="bg-emerald-500/10"
			iconColor="text-emerald-400"
		/>
		<StatCard
			label="Thèmes en attente"
			value={data.pendingThemes.length}
			iconBg="bg-amber-500/10"
			iconColor="text-amber-400"
		/>
		<StatCard
			label="Bug reports ouverts"
			value={data.pendingBugReports.length}
			iconBg="bg-rose-500/10"
			iconColor="text-rose-400"
		/>
	</div>

	{#if data.pendingThemes.length > 0 || data.pendingBugReports.length > 0}
		<div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
			{#if data.pendingThemes.length > 0}
				<div class="bg-slate-900 border border-slate-800 rounded-3xl p-5 sm:p-6 space-y-4">
					<div class="flex items-center justify-between gap-3">
						<h2 class="font-bold text-white text-lg">Thèmes en attente</h2>
						<a href="/admin/themes" class="text-xs font-medium text-violet-400 hover:text-violet-300">
							Tout voir →
						</a>
					</div>
					<div class="divide-y divide-slate-800">
						{#each data.pendingThemes.slice(0, 5) as theme (theme.id)}
							<div class="py-3 flex items-center justify-between gap-3">
								<div class="min-w-0">
									<p class="text-sm font-medium text-white truncate">{theme.name}</p>
									<p class="text-xs text-slate-400 truncate">
										Mis à jour le {formatDate(theme.updatedAt)}
									</p>
								</div>
								<a
									href="/admin/themes/{theme.id}"
									class="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-200 shrink-0"
								>
									Aperçu
								</a>
							</div>
						{/each}
					</div>
				</div>
			{/if}

			{#if data.pendingBugReports.length > 0}
				<div class="bg-slate-900 border border-slate-800 rounded-3xl p-5 sm:p-6 space-y-4">
					<div class="flex items-center justify-between gap-3">
						<h2 class="font-bold text-white text-lg">Bug reports récents</h2>
						<a href="/admin/bug-reports" class="text-xs font-medium text-violet-400 hover:text-violet-300">
							Tout voir →
						</a>
					</div>
					<div class="divide-y divide-slate-800">
						{#each data.pendingBugReports as report (report.id)}
							<div class="py-3 flex items-center justify-between gap-3">
								<div class="min-w-0">
									<p class="text-sm font-medium text-white truncate">{report.message}</p>
									<p class="text-xs text-slate-400 truncate">
										{report.user?.userName || 'Anonyme'} • {formatDate(report.createdAt)}
									</p>
								</div>
								<AdminStatusBadge status={report.status} />
							</div>
						{/each}
					</div>
				</div>
			{/if}
		</div>
	{/if}

	<div class="space-y-4">
		<AdminFilterBar
			bind:search
			searchPlaceholder="Rechercher par pseudo, email, slug ou ID..."
			onSearchSubmit={() => (page = 1)}
		>
			{#snippet filters()}
				<select
					bind:value={roleFilter}
					onchange={() => (page = 1)}
					class="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-sm text-slate-200 focus:outline-none focus:border-violet-500/60"
				>
					<option value="ALL">Tous les rôles</option>
					{#each data.roles as role (role.id)}
						<option value={role.id}>{role.name}</option>
					{/each}
				</select>

				<select
					bind:value={badgeFilter}
					onchange={() => (page = 1)}
					class="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-sm text-slate-200 focus:outline-none focus:border-violet-500/60"
				>
					<option value="ALL">Tous les statuts</option>
					<option value="PREMIUM">Premium</option>
					<option value="PARTNER">Partenaire</option>
					<option value="VERIFIED">Vérifié</option>
				</select>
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
								<button
									type="button"
									onclick={() => openUserModal(u.id)}
									class="px-3 py-1.5 rounded-xl bg-violet-600/20 hover:bg-violet-600/30 text-violet-300 text-xs font-medium border border-violet-500/30 transition-colors"
								>
									Gérer
								</button>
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
	maxWidth="max-w-3xl"
	onclose={() => {
		userModalOpen = false;
		selectedUserId = null;
	}}
>
	{#if loadingUserDetail}
		<div class="py-10 text-center text-slate-400 text-sm">Chargement des détails...</div>
	{:else if userDetail}
		<div class="space-y-6">
			<div class="grid grid-cols-2 sm:grid-cols-4 gap-3">
				<div class="bg-slate-950 border border-slate-800 rounded-2xl p-3">
					<p class="text-[11px] text-slate-500">Rang</p>
					<p class="text-lg font-bold text-white">#{userDetail.stats.rank}</p>
				</div>
				<div class="bg-slate-950 border border-slate-800 rounded-2xl p-3">
					<p class="text-[11px] text-slate-500">Vues totales</p>
					<p class="text-lg font-bold text-white">{userDetail.stats.totalViews}</p>
				</div>
				<div class="bg-slate-950 border border-slate-800 rounded-2xl p-3">
					<p class="text-[11px] text-slate-500">Clics / CTR</p>
					<p class="text-lg font-bold text-white">{userDetail.stats.totalLinkClicks} ({userDetail.stats.ctr})</p>
				</div>
				<div class="bg-slate-950 border border-slate-800 rounded-2xl p-3">
					<p class="text-[11px] text-slate-500">Sessions</p>
					<p class="text-lg font-bold text-white">{userDetail.stats.sessionCount}</p>
				</div>
			</div>

			<div class="bg-slate-950/60 border border-slate-800 rounded-2xl p-4 space-y-3">
				<h4 class="text-sm font-semibold text-white">Profil</h4>
				<div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
					<input
						type="text"
						bind:value={editUserName}
						placeholder="Pseudo"
						class="px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-sm text-white"
					/>
					<input
						type="email"
						bind:value={editEmail}
						placeholder="Email"
						class="px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-sm text-white"
					/>
					<input
						type="email"
						bind:value={editPublicEmail}
						placeholder="Email public"
						class="px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-sm text-white"
					/>
				</div>
				<button
					type="button"
					disabled={savingAction}
					onclick={saveProfile}
					class="px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold transition-colors disabled:opacity-50"
				>
					Enregistrer le profil
				</button>
			</div>

			<div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
				<div class="bg-slate-950/60 border border-slate-800 rounded-2xl p-4 space-y-3">
					<h4 class="text-sm font-semibold text-white">Rôle</h4>
					<div class="flex items-center gap-2">
						<select
							bind:value={editRoleId}
							class="flex-1 px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-sm text-white"
						>
							{#each userDetail.roles as r (r.id)}
								<option value={r.id}>{r.name}</option>
							{/each}
						</select>
						<button
							type="button"
							disabled={savingAction}
							onclick={saveRole}
							class="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-semibold"
						>
							Appliquer
						</button>
					</div>
				</div>

				<div class="bg-slate-950/60 border border-slate-800 rounded-2xl p-4 space-y-3">
					<h4 class="text-sm font-semibold text-white">Badges</h4>
					<div class="flex flex-wrap gap-4 text-xs text-slate-300">
						<label class="flex items-center gap-2 cursor-pointer">
							<input type="checkbox" bind:checked={editVerified} class="rounded" />
							Vérifié
						</label>
						<label class="flex items-center gap-2 cursor-pointer">
							<input type="checkbox" bind:checked={editPartner} class="rounded" />
							Partenaire
						</label>
						<label class="flex items-center gap-2 cursor-pointer">
							<input type="checkbox" bind:checked={editPremium} class="rounded" />
							Premium
						</label>
					</div>
					<button
						type="button"
						disabled={savingAction}
						onclick={saveBadges}
						class="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-semibold"
					>
						Mettre à jour les badges
					</button>
				</div>
			</div>

			{#if userDetail.plinkks?.length > 0}
				<div class="bg-slate-950/60 border border-slate-800 rounded-2xl p-4 space-y-3">
					<h4 class="text-sm font-semibold text-white">Plinkks ({userDetail.plinkks.length})</h4>
					<div class="divide-y divide-slate-800">
						{#each userDetail.plinkks as p (p.id)}
							<div class="py-2.5 flex items-center justify-between gap-3 text-xs">
								<div class="min-w-0">
									<span class="font-medium text-white">{p.name}</span>
									<span class="text-slate-400 ml-2">/{p.slug}</span>
									<span class="text-slate-500 ml-2">({p.views} vues)</span>
								</div>
								<button
									type="button"
									onclick={() => togglePlinkkActive(p.id, p.isActive)}
									class="px-2.5 py-1 rounded-lg border text-xs font-medium {p.isActive
										? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
										: 'bg-rose-500/10 text-rose-400 border-rose-500/20'}"
								>
									{p.isActive ? 'Actif' : 'Désactivé'}
								</button>
							</div>
						{/each}
					</div>
				</div>
			{/if}

			<div class="bg-slate-950/60 border border-slate-800 rounded-2xl p-4 space-y-3">
				<h4 class="text-sm font-semibold text-white">Sécurité & Modération</h4>
				<div class="flex flex-wrap gap-2">
					<button
						type="button"
						disabled={savingAction}
						onclick={disable2FA}
						class="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium"
					>
						Désactiver 2FA
					</button>
					<button
						type="button"
						disabled={savingAction}
						onclick={forcePasswordReset}
						class="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium"
					>
						Forcer reset MDP
					</button>
					<button
						type="button"
						disabled={savingAction}
						onclick={impersonateUser}
						class="px-3 py-1.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-500/30 text-xs font-medium"
					>
						Impersonate
					</button>
					<button
						type="button"
						disabled={savingAction}
						onclick={() =>
							(deleteUserTarget = {
								id: userDetail.targetUser.id,
								userName: userDetail.targetUser.userName
							})}
						class="px-3 py-1.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 border border-rose-500/30 text-xs font-medium"
					>
						Supprimer le compte
					</button>
				</div>

				<div class="pt-3 border-t border-slate-800 flex flex-col sm:flex-row gap-2">
					{#if userDetail.banInfo}
						<button
							type="button"
							disabled={savingAction}
							onclick={unbanUserEmail}
							class="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold"
						>
							Révoquer le bannissement email
						</button>
					{:else}
						<input
							type="text"
							bind:value={banReason}
							placeholder="Raison du ban"
							class="flex-1 px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-xs text-white"
						/>
						<input
							type="number"
							bind:value={banMinutes}
							placeholder="Durée (min, vide = perm)"
							class="w-44 px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-xs text-white"
						/>
						<button
							type="button"
							disabled={savingAction}
							onclick={banUserEmail}
							class="px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold shrink-0"
						>
							Bannir l'email
						</button>
					{/if}
				</div>
			</div>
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

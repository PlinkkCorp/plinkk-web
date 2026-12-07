<script lang="ts">
	import { onMount } from 'svelte';
	import PageHeader from '$lib/components/PageHeader.svelte';
	import { Button, FormSelect } from '@kotbo/ui';
	import AdminDataTable from '$lib/components/admin/AdminDataTable.svelte';
	import AdminFilterBar from '$lib/components/admin/AdminFilterBar.svelte';
	import AdminPagination from '$lib/components/admin/AdminPagination.svelte';
	import AdminStatusBadge from '$lib/components/admin/AdminStatusBadge.svelte';
	import AdminConfirmModal from '$lib/components/admin/AdminConfirmModal.svelte';
	import { toast } from '$lib/stores/toast.svelte';

	interface AdminSessionItem {
		id: string;
		ip: string | null;
		userAgent: string | null;
		createdAt: string;
		lastActiveAt: string | null;
		expiresAt: string;
		user: {
			id: string;
			userName: string;
			email: string;
			image: string | null;
		};
	}

	let sessions = $state<AdminSessionItem[]>([]);
	let total = $state(0);
	let currentSessionId = $state<string | null>(null);
	let page = $state(1);
	const limit = 20;
	let search = $state('');
	let sort = $state<'desc' | 'asc'>('desc');
	let loading = $state(true);

	let revokeTarget = $state<AdminSessionItem | null>(null);
	let revoking = $state(false);

	const totalPages = $derived(Math.max(1, Math.ceil(total / limit)));

	async function fetchSessions() {
		loading = true;
		try {
			const params = new URLSearchParams({
				page: String(page),
				limit: String(limit),
				sort
			});
			if (search.trim()) params.set('search', search.trim());
			const res = await fetch(`/admin/sessions/api?${params.toString()}`);
			if (!res.ok) throw new Error();
			const json = await res.json();
			sessions = json.sessions || [];
			total = json.total || 0;
			currentSessionId = json.currentSessionId || null;
		} catch {
			toast.show('Impossible de charger les sessions', 'error');
		} finally {
			loading = false;
		}
	}

	onMount(() => {
		fetchSessions();
	});

	async function handleRevoke() {
		if (!revokeTarget) return;
		revoking = true;
		try {
			const res = await fetch(`/admin/sessions/${encodeURIComponent(revokeTarget.id)}`, {
				method: 'DELETE'
			});
			if (res.ok) {
				toast.show('Session révoquée', 'success');
				revokeTarget = null;
				await fetchSessions();
			} else {
				const err = await res.json().catch(() => ({}));
				toast.show(err.error || 'Erreur lors de la révocation', 'error');
			}
		} catch {
			toast.show('Erreur réseau', 'error');
		} finally {
			revoking = false;
		}
	}

	function formatDate(iso: string | null) {
		if (!iso) return '—';
		return new Date(iso).toLocaleString('fr-FR', { dateStyle: 'medium', timeStyle: 'short' });
	}
</script>

<svelte:head>
	<title>Sessions globales — Admin Plinkk</title>
</svelte:head>

<div class="space-y-6 min-w-0">
	<PageHeader
		title="Sessions globales"
		subtitle="Surveillez et révoquez les sessions actives des utilisateurs."
	/>

	<AdminFilterBar
		bind:search
		searchPlaceholder="Rechercher par pseudo ou email..."
		onSearchSubmit={() => {
			page = 1;
			fetchSessions();
		}}
	>
		{#snippet filters()}
			<FormSelect
				bind:value={sort}
				onchange={() => {
					page = 1;
					fetchSessions();
				}}
				ariaLabel="Tri"
			>
				<option value="desc">Plus récentes</option>
				<option value="asc">Plus anciennes</option>
			</FormSelect>
			<Button
				variant="primary"
				size="sm"
				onclick={() => {
					page = 1;
					fetchSessions();
				}}
			>
				Rechercher
			</Button>
		{/snippet}
	</AdminFilterBar>

	<AdminDataTable
		title="Sessions actives"
		{loading}
		empty={sessions.length === 0}
		emptyMessage="Aucune session trouvée."
	>
		{#snippet head()}
			<tr>
				<th class="px-5 py-3.5">Utilisateur</th>
				<th class="px-5 py-3.5">Appareil / User-Agent</th>
				<th class="px-5 py-3.5">IP</th>
				<th class="px-5 py-3.5">Dernière activité</th>
				<th class="px-5 py-3.5 text-right">Action</th>
			</tr>
		{/snippet}

		{#snippet body()}
			{#each sessions as s (s.id)}
				{@const isCurrent = s.id === currentSessionId}
				<tr class="hover:bg-slate-800/30">
					<td class="px-5 py-3.5">
						<div class="min-w-0">
							<div class="flex items-center gap-2">
								<a
									href="/admin?openUser={s.user.id}"
									class="text-sm font-medium text-white hover:text-violet-400 truncate max-w-[180px]"
								>
									{s.user.userName}
								</a>
								{#if isCurrent}
									<AdminStatusBadge status="ACTIVE" label="Actuelle" />
								{/if}
							</div>
							<p class="text-xs text-slate-400 truncate max-w-[200px]">{s.user.email}</p>
						</div>
					</td>
					<td class="px-5 py-3.5 text-xs text-slate-300 max-w-xs truncate" title={s.userAgent || ''}>
						{s.userAgent || 'Inconnu'}
					</td>
					<td class="px-5 py-3.5 text-xs font-mono text-slate-400 whitespace-nowrap">
						{s.ip || '—'}
					</td>
					<td class="px-5 py-3.5 text-xs text-slate-400 whitespace-nowrap">
						{formatDate(s.lastActiveAt || s.createdAt)}
					</td>
					<td class="px-5 py-3.5 text-right whitespace-nowrap">
						{#if !isCurrent}
							<Button variant="danger" size="sm" onclick={() => (revokeTarget = s)}>
								Révoquer
							</Button>
						{/if}
					</td>
				</tr>
			{/each}
		{/snippet}

		{#snippet footer()}
			<AdminPagination
				{page}
				{totalPages}
				{total}
				label="sessions"
				onPageChange={(next) => {
					page = next;
					fetchSessions();
				}}
			/>
		{/snippet}
	</AdminDataTable>
</div>

<AdminConfirmModal
	open={revokeTarget !== null}
	title="Révoquer la session ?"
	message={revokeTarget
		? `Déconnecter la session de ${revokeTarget.user.userName} (${revokeTarget.ip || 'IP inconnue'}) ?`
		: ''}
	confirmLabel="Révoquer"
	loading={revoking}
	onconfirm={handleRevoke}
	oncancel={() => (revokeTarget = null)}
/>

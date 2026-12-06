<script lang="ts">
	import { onMount } from 'svelte';
	import PageHeader from '$lib/components/PageHeader.svelte';
	import Modal from '$lib/components/Modal.svelte';
	import AdminDataTable from '$lib/components/admin/AdminDataTable.svelte';
	import AdminFilterBar from '$lib/components/admin/AdminFilterBar.svelte';
	import AdminStatusBadge from '$lib/components/admin/AdminStatusBadge.svelte';
	import AdminConfirmModal from '$lib/components/admin/AdminConfirmModal.svelte';
	import { toast } from '$lib/stores/toast.svelte';

	interface SlugBan {
		id: string;
		slug: string;
		reason: string | null;
		createdAt: string;
	}

	interface EmailBan {
		id: string;
		email: string;
		reason: string | null;
		time: number | null;
		createdAt: string;
		revoquedAt: string | null;
	}

	let tab = $state<'emails' | 'slugs'>('emails');
	let search = $state('');

	let emailBans = $state<EmailBan[]>([]);
	let slugBans = $state<SlugBan[]>([]);
	let loading = $state(true);

	// Add Email Ban modal
	let addEmailOpen = $state(false);
	let newEmail = $state('');
	let newEmailReason = $state('');
	let newEmailMinutes = $state('');
	let submitting = $state(false);

	// Add Slug Ban modal
	let addSlugOpen = $state(false);
	let newSlug = $state('');
	let newSlugReason = $state('');

	// Confirm delete/revoke
	let confirmTarget = $state<{ type: 'email' | 'slug'; idOrEmail: string; label: string } | null>(null);
	let revoking = $state(false);

	const filteredEmails = $derived.by(() => {
		const q = search.trim().toLowerCase();
		if (!q) return emailBans;
		return emailBans.filter(
			(b) =>
				b.email.toLowerCase().includes(q) ||
				(b.reason || '').toLowerCase().includes(q)
		);
	});

	const filteredSlugs = $derived.by(() => {
		const q = search.trim().toLowerCase();
		if (!q) return slugBans;
		return slugBans.filter(
			(b) =>
				b.slug.toLowerCase().includes(q) ||
				(b.reason || '').toLowerCase().includes(q)
		);
	});

	async function loadAll() {
		loading = true;
		try {
			const [emailsRes, slugsRes] = await Promise.all([
				fetch('/api/users/bans/emails'),
				fetch('/api/bans')
			]);
			if (emailsRes.ok) {
				const d = await emailsRes.json();
				emailBans = Array.isArray(d.bans) ? d.bans : Array.isArray(d) ? d : [];
			}
			if (slugsRes.ok) {
				const d = await slugsRes.json();
				slugBans = Array.isArray(d.bans) ? d.bans : [];
			}
		} catch {
			toast.show('Erreur lors du chargement des bannissements', 'error');
		} finally {
			loading = false;
		}
	}

	onMount(() => {
		loadAll();
	});

	async function submitEmailBan(e: SubmitEvent) {
		e.preventDefault();
		if (!newEmail.trim()) {
			toast.show('Email requis', 'error');
			return;
		}
		submitting = true;
		try {
			const mins = newEmailMinutes.trim() ? Number(newEmailMinutes) : undefined;
			const res = await fetch('/api/users/bans/emails', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					email: newEmail.trim(),
					reason: newEmailReason.trim() || undefined,
					time: mins !== undefined && !Number.isNaN(mins) ? mins : undefined
				})
			});
			if (res.ok) {
				toast.show('Email banni avec succès', 'success');
				addEmailOpen = false;
				newEmail = '';
				newEmailReason = '';
				newEmailMinutes = '';
				await loadAll();
			} else {
				const err = await res.json().catch(() => ({}));
				toast.show(err.error || 'Erreur lors du bannissement', 'error');
			}
		} catch {
			toast.show('Erreur réseau', 'error');
		} finally {
			submitting = false;
		}
	}

	async function submitSlugBan(e: SubmitEvent) {
		e.preventDefault();
		if (!newSlug.trim()) {
			toast.show('Slug requis', 'error');
			return;
		}
		submitting = true;
		try {
			const res = await fetch('/api/bans', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					slug: newSlug.trim(),
					reason: newSlugReason.trim() || undefined
				})
			});
			if (res.ok) {
				toast.show('Slug banni avec succès', 'success');
				addSlugOpen = false;
				newSlug = '';
				newSlugReason = '';
				await loadAll();
			} else {
				const err = await res.json().catch(() => ({}));
				toast.show(err.error || 'Erreur lors du bannissement', 'error');
			}
		} catch {
			toast.show('Erreur réseau', 'error');
		} finally {
			submitting = false;
		}
	}

	async function handleConfirmRevoke() {
		if (!confirmTarget) return;
		revoking = true;
		try {
			const url =
				confirmTarget.type === 'email'
					? `/api/users/bans/emails?email=${encodeURIComponent(confirmTarget.idOrEmail)}`
					: `/api/bans?id=${encodeURIComponent(confirmTarget.idOrEmail)}`;
			const res = await fetch(url, { method: 'DELETE' });
			if (res.ok) {
				toast.show('Bannissement révoqué', 'success');
				confirmTarget = null;
				await loadAll();
			} else {
				toast.show('Erreur lors de la révocation', 'error');
			}
		} catch {
			toast.show('Erreur réseau', 'error');
		} finally {
			revoking = false;
		}
	}

	function formatDate(iso: string) {
		return new Date(iso).toLocaleString('fr-FR', { dateStyle: 'medium', timeStyle: 'short' });
	}
</script>

<svelte:head>
	<title>Bannissements — Admin Plinkk</title>
</svelte:head>

<div class="space-y-6">
	<PageHeader
		title="Bannissements"
		subtitle="Gérez les emails et slugs bannis de la plateforme."
	>
		{#snippet actions()}
			<button
				type="button"
				onclick={() => (addEmailOpen = true)}
				class="px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-sm font-semibold transition-colors"
			>
				+ Bannir un email
			</button>
			<button
				type="button"
				onclick={() => (addSlugOpen = true)}
				class="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-sm font-semibold border border-slate-700 transition-colors"
			>
				+ Bannir un slug
			</button>
		{/snippet}
	</PageHeader>

	<AdminFilterBar bind:search searchPlaceholder="Rechercher un email, slug ou raison...">
		{#snippet filters()}
			<div class="flex items-center gap-1 bg-slate-950 p-1 rounded-xl border border-slate-800">
				<button
					type="button"
					onclick={() => (tab = 'emails')}
					class="px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors {tab === 'emails'
						? 'bg-violet-600 text-white'
						: 'text-slate-400 hover:text-white'}"
				>
					Emails ({emailBans.length})
				</button>
				<button
					type="button"
					onclick={() => (tab = 'slugs')}
					class="px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors {tab === 'slugs'
						? 'bg-violet-600 text-white'
						: 'text-slate-400 hover:text-white'}"
				>
					Slugs ({slugBans.length})
				</button>
			</div>
		{/snippet}
	</AdminFilterBar>

	{#if tab === 'emails'}
		<AdminDataTable
			title="Emails bannis"
			{loading}
			empty={filteredEmails.length === 0}
			emptyMessage="Aucun email banni."
		>
			{#snippet head()}
				<tr>
					<th class="px-5 py-3.5">Email</th>
					<th class="px-5 py-3.5">Raison</th>
					<th class="px-5 py-3.5">Statut</th>
					<th class="px-5 py-3.5">Date</th>
					<th class="px-5 py-3.5 text-right">Action</th>
				</tr>
			{/snippet}

			{#snippet body()}
				{#each filteredEmails as ban (ban.id)}
					<tr class="hover:bg-slate-800/30">
						<td class="px-5 py-3.5 font-medium text-white">{ban.email}</td>
						<td class="px-5 py-3.5 text-slate-300 text-xs max-w-xs truncate">{ban.reason || '—'}</td>
						<td class="px-5 py-3.5">
							{#if ban.revoquedAt}
								<AdminStatusBadge status="REVOKED" />
							{:else}
								<AdminStatusBadge
									status="BANNED"
									label={ban.time && ban.time > 0 ? `${ban.time} min` : 'Permanent'}
								/>
							{/if}
						</td>
						<td class="px-5 py-3.5 text-slate-400 text-xs whitespace-nowrap">{formatDate(ban.createdAt)}</td>
						<td class="px-5 py-3.5 text-right whitespace-nowrap">
							{#if !ban.revoquedAt}
								<button
									type="button"
									onclick={() =>
										(confirmTarget = { type: 'email', idOrEmail: ban.email, label: ban.email })}
									class="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium"
								>
									Révoquer
								</button>
							{/if}
						</td>
					</tr>
				{/each}
			{/snippet}
		</AdminDataTable>
	{:else}
		<AdminDataTable
			title="Slugs bannis"
			{loading}
			empty={filteredSlugs.length === 0}
			emptyMessage="Aucun slug banni."
		>
			{#snippet head()}
				<tr>
					<th class="px-5 py-3.5">Slug</th>
					<th class="px-5 py-3.5">Raison</th>
					<th class="px-5 py-3.5">Date</th>
					<th class="px-5 py-3.5 text-right">Action</th>
				</tr>
			{/snippet}

			{#snippet body()}
				{#each filteredSlugs as ban (ban.id)}
					<tr class="hover:bg-slate-800/30">
						<td class="px-5 py-3.5 font-mono text-white">/{ban.slug}</td>
						<td class="px-5 py-3.5 text-slate-300 text-xs max-w-xs truncate">{ban.reason || '—'}</td>
						<td class="px-5 py-3.5 text-slate-400 text-xs whitespace-nowrap">{formatDate(ban.createdAt)}</td>
						<td class="px-5 py-3.5 text-right whitespace-nowrap">
							<button
								type="button"
								onclick={() =>
									(confirmTarget = { type: 'slug', idOrEmail: ban.id, label: `/${ban.slug}` })}
								class="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium"
							>
								Supprimer
							</button>
						</td>
					</tr>
				{/each}
			{/snippet}
		</AdminDataTable>
	{/if}
</div>

<Modal bind:open={addEmailOpen} title="Bannir un email" onclose={() => (addEmailOpen = false)}>
	<form onsubmit={submitEmailBan} class="space-y-4">
		<div>
			<label for="ban-email" class="block text-xs font-medium text-slate-400 mb-1.5">Email</label>
			<input
				id="ban-email"
				type="email"
				required
				bind:value={newEmail}
				placeholder="utilisateur@exemple.com"
				class="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white"
			/>
		</div>
		<div>
			<label for="ban-email-reason" class="block text-xs font-medium text-slate-400 mb-1.5">Raison</label>
			<input
				id="ban-email-reason"
				type="text"
				bind:value={newEmailReason}
				placeholder="Spam, abus..."
				class="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white"
			/>
		</div>
		<div>
			<label for="ban-email-time" class="block text-xs font-medium text-slate-400 mb-1.5">
				Durée en minutes (laisser vide pour permanent)
			</label>
			<input
				id="ban-email-time"
				type="number"
				bind:value={newEmailMinutes}
				placeholder="Permanent"
				class="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white"
			/>
		</div>
		<div class="flex justify-end gap-2 pt-2">
			<button
				type="button"
				onclick={() => (addEmailOpen = false)}
				class="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 text-sm"
			>
				Annuler
			</button>
			<button
				type="submit"
				disabled={submitting}
				class="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-sm font-semibold disabled:opacity-50"
			>
				{submitting ? 'Enregistrement...' : 'Bannir'}
			</button>
		</div>
	</form>
</Modal>

<Modal bind:open={addSlugOpen} title="Bannir un slug" onclose={() => (addSlugOpen = false)}>
	<form onsubmit={submitSlugBan} class="space-y-4">
		<div>
			<label for="ban-slug" class="block text-xs font-medium text-slate-400 mb-1.5">Slug</label>
			<input
				id="ban-slug"
				type="text"
				required
				bind:value={newSlug}
				placeholder="slug-interdit"
				class="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white"
			/>
		</div>
		<div>
			<label for="ban-slug-reason" class="block text-xs font-medium text-slate-400 mb-1.5">Raison</label>
			<input
				id="ban-slug-reason"
				type="text"
				bind:value={newSlugReason}
				placeholder="Raison..."
				class="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white"
			/>
		</div>
		<div class="flex justify-end gap-2 pt-2">
			<button
				type="button"
				onclick={() => (addSlugOpen = false)}
				class="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 text-sm"
			>
				Annuler
			</button>
			<button
				type="submit"
				disabled={submitting}
				class="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-sm font-semibold disabled:opacity-50"
			>
				{submitting ? 'Enregistrement...' : 'Bannir'}
			</button>
		</div>
	</form>
</Modal>

<AdminConfirmModal
	open={confirmTarget !== null}
	title="Révoquer le bannissement ?"
	message={confirmTarget ? `Voulez-vous lever le bannissement pour ${confirmTarget.label} ?` : ''}
	confirmLabel="Révoquer"
	danger={false}
	loading={revoking}
	onconfirm={handleConfirmRevoke}
	oncancel={() => (confirmTarget = null)}
/>

<script lang="ts">
	import { onMount } from 'svelte';
	import PageHeader from '$lib/components/PageHeader.svelte';
	import { Button, FormInput, Modal, Tabs } from '@kotbo/ui';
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

<div class="space-y-6 min-w-0">
	<PageHeader
		title="Bannissements"
		subtitle="Gérez les emails et slugs bannis de la plateforme."
	>
		{#snippet actions()}
			<Button variant="danger" size="sm" icon="plus" onclick={() => (addEmailOpen = true)}>
				Bannir un email
			</Button>
			<Button variant="secondary" size="sm" icon="plus" onclick={() => (addSlugOpen = true)}>
				Bannir un slug
			</Button>
		{/snippet}
	</PageHeader>

	<AdminFilterBar bind:search searchPlaceholder="Rechercher un email, slug ou raison...">
		{#snippet filters()}
			<div class="max-w-full overflow-x-auto no-scrollbar">
				<Tabs
					tabs={[
						{ id: 'emails', label: 'Emails', badge: emailBans.length },
						{ id: 'slugs', label: 'Slugs', badge: slugBans.length }
					]}
					active={tab}
					onchange={(id) => (tab = id as 'emails' | 'slugs')}
					label="Type de bannissement"
				/>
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
								<Button
									variant="secondary"
									size="sm"
									onclick={() =>
										(confirmTarget = { type: 'email', idOrEmail: ban.email, label: ban.email })}
								>
									Révoquer
								</Button>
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
							<Button
								variant="secondary"
								size="sm"
								onclick={() =>
									(confirmTarget = { type: 'slug', idOrEmail: ban.id, label: `/${ban.slug}` })}
							>
								Supprimer
							</Button>
						</td>
					</tr>
				{/each}
			{/snippet}
		</AdminDataTable>
	{/if}
</div>

<Modal bind:open={addEmailOpen} title="Bannir un email" onClose={() => (addEmailOpen = false)}>
	<form onsubmit={submitEmailBan} class="space-y-4">
		<div>
			<label for="ban-email" class="block text-xs font-medium text-slate-400 mb-1.5">Email</label>
			<FormInput
				id="ban-email"
				type="email"
				required
				bind:value={newEmail}
				placeholder="utilisateur@exemple.com"
			/>
		</div>
		<div>
			<label for="ban-email-reason" class="block text-xs font-medium text-slate-400 mb-1.5">Raison</label>
			<FormInput
				id="ban-email-reason"
				type="text"
				bind:value={newEmailReason}
				placeholder="Spam, abus..."
			/>
		</div>
		<div>
			<label for="ban-email-time" class="block text-xs font-medium text-slate-400 mb-1.5">
				Durée en minutes (laisser vide pour permanent)
			</label>
			<FormInput
				id="ban-email-time"
				type="number"
				bind:value={newEmailMinutes}
				placeholder="Permanent"
			/>
		</div>
		<div class="flex justify-end gap-2 pt-2">
			<Button variant="secondary" onclick={() => (addEmailOpen = false)}>
				Annuler
			</Button>
			<Button type="submit" variant="danger" loading={submitting}>
				{submitting ? 'Enregistrement...' : 'Bannir'}
			</Button>
		</div>
	</form>
</Modal>

<Modal bind:open={addSlugOpen} title="Bannir un slug" onClose={() => (addSlugOpen = false)}>
	<form onsubmit={submitSlugBan} class="space-y-4">
		<div>
			<label for="ban-slug" class="block text-xs font-medium text-slate-400 mb-1.5">Slug</label>
			<FormInput
				id="ban-slug"
				type="text"
				required
				bind:value={newSlug}
				placeholder="slug-interdit"
			/>
		</div>
		<div>
			<label for="ban-slug-reason" class="block text-xs font-medium text-slate-400 mb-1.5">Raison</label>
			<FormInput
				id="ban-slug-reason"
				type="text"
				bind:value={newSlugReason}
				placeholder="Raison..."
			/>
		</div>
		<div class="flex justify-end gap-2 pt-2">
			<Button variant="secondary" onclick={() => (addSlugOpen = false)}>
				Annuler
			</Button>
			<Button type="submit" variant="danger" loading={submitting}>
				{submitting ? 'Enregistrement...' : 'Bannir'}
			</Button>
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

<script lang="ts">
	import { invalidateAll } from '$app/navigation';
	import PageHeader from '$lib/components/PageHeader.svelte';
	import StatCard from '$lib/components/StatCard.svelte';
	import AdminDataTable from '$lib/components/admin/AdminDataTable.svelte';
	import AdminStatusBadge from '$lib/components/admin/AdminStatusBadge.svelte';
	import { toast } from '$lib/stores/toast.svelte';

	let { data } = $props();

	let emailsEnabled = $state(data.emailsEnabled);
	let toggling = $state(false);
	let processingQueue = $state(false);

	// Send campaign/email form
	let subject = $state('');
	let htmlContent = $state('');
	let targetType = $state<'all' | 'role' | 'custom'>('role');
	let selectedRoleId = $state(data.roles[0]?.id || '');
	let customEmails = $state('');
	let sending = $state(false);

	async function toggleEmails() {
		toggling = true;
		try {
			const next = !emailsEnabled;
			const res = await fetch('/admin/emails/toggle', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ enabled: next })
			});
			if (res.ok) {
				emailsEnabled = next;
				toast.show(next ? 'Campagnes emails activées' : 'Campagnes emails désactivées', 'success');
			} else {
				toast.show('Erreur lors du basculement', 'error');
			}
		} catch {
			toast.show('Erreur réseau', 'error');
		} finally {
			toggling = false;
		}
	}

	async function processQueue() {
		processingQueue = true;
		try {
			const res = await fetch('/admin/emails/queue/process', { method: 'POST' });
			if (res.ok) {
				toast.show('File d\'attente traitée', 'success');
				await invalidateAll();
			} else {
				toast.show('Erreur lors du traitement', 'error');
			}
		} catch {
			toast.show('Erreur réseau', 'error');
		} finally {
			processingQueue = false;
		}
	}

	async function cancelQueuedEmail(id: string) {
		try {
			const res = await fetch(`/admin/emails/queue/cancel/${encodeURIComponent(id)}`, {
				method: 'POST'
			});
			if (res.ok) {
				toast.show('Email annulé', 'success');
				await invalidateAll();
			} else {
				toast.show("Impossible d'annuler", 'error');
			}
		} catch {
			toast.show('Erreur réseau', 'error');
		}
	}

	async function sendEmail(e: SubmitEvent) {
		e.preventDefault();
		if (!subject.trim() || !htmlContent.trim()) return;
		sending = true;
		try {
			const res = await fetch('/api/admin/emails/send', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					subject: subject.trim(),
					html: htmlContent.trim(),
					targetType,
					roleId: targetType === 'role' ? selectedRoleId : undefined,
					emails:
						targetType === 'custom'
							? customEmails
									.split(',')
									.map((s) => s.trim())
									.filter(Boolean)
							: undefined
				})
			});
			if (res.ok) {
				toast.show('Envoi programmé', 'success');
				subject = '';
				htmlContent = '';
				await invalidateAll();
			} else {
				const err = await res.json().catch(() => ({}));
				toast.show(err.error || "Erreur lors de l'envoi", 'error');
			}
		} catch {
			toast.show('Erreur réseau', 'error');
		} finally {
			sending = false;
		}
	}

	function formatDate(iso: string | null) {
		if (!iso) return '—';
		return new Date(iso).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' });
	}
</script>

<svelte:head>
	<title>Emails & File d'attente — Admin Plinkk</title>
</svelte:head>

<div class="space-y-6">
	<PageHeader title="Emails & Campagnes" subtitle="Quota mensuel, envois groupés et file d'attente.">
		{#snippet actions()}
			<button
				type="button"
				disabled={toggling}
				onclick={toggleEmails}
				class="px-4 py-2 rounded-xl text-xs font-semibold border transition-colors {emailsEnabled
					? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
					: 'bg-rose-500/15 text-rose-300 border-rose-500/30'}"
			>
				{emailsEnabled ? 'Campagnes : Activées' : 'Campagnes : Désactivées'}
			</button>
			<button
				type="button"
				disabled={processingQueue}
				onclick={processQueue}
				class="px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold disabled:opacity-50"
			>
				{processingQueue ? 'Traitement...' : 'Traiter la file'}
			</button>
		{/snippet}
	</PageHeader>

	<div class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
		<StatCard
			label="Envoyés ce mois"
			value={data.quota.total}
			subtext="Limite : {data.quota.limit}"
		/>
		<StatCard label="En attente (file)" value={data.queueStats.pending ?? 0} />
		<StatCard
			label="Envoyés (file)"
			value={data.queueStats.sent ?? 0}
			iconBg="bg-emerald-500/10"
			iconColor="text-emerald-400"
		/>
		<StatCard
			label="Échecs (file)"
			value={data.queueStats.failed ?? 0}
			iconBg="bg-rose-500/10"
			iconColor="text-rose-400"
		/>
	</div>

	<form
		onsubmit={sendEmail}
		class="bg-slate-900 border border-slate-800 rounded-3xl p-6 space-y-4"
	>
		<h2 class="font-bold text-white text-lg">Envoyer un email / campagne</h2>
		<div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
			<div>
				<label for="em-target" class="block text-xs font-medium text-slate-400 mb-1">Cible</label>
				<select
					id="em-target"
					bind:value={targetType}
					class="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white"
				>
					<option value="role">Par rôle</option>
					<option value="all">Tous les utilisateurs</option>
					<option value="custom">Liste personnalisée</option>
				</select>
			</div>

			{#if targetType === 'role'}
				<div>
					<label for="em-role" class="block text-xs font-medium text-slate-400 mb-1">Rôle</label>
					<select
						id="em-role"
						bind:value={selectedRoleId}
						class="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white"
					>
						{#each data.roles as r (r.id)}
							<option value={r.id}>{r.name}</option>
						{/each}
					</select>
				</div>
			{:else if targetType === 'custom'}
				<div>
					<label for="em-list" class="block text-xs font-medium text-slate-400 mb-1">Emails (séparés par virgule)</label>
					<input
						id="em-list"
						type="text"
						bind:value={customEmails}
						placeholder="a@b.com, c@d.com"
						class="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white"
					/>
				</div>
			{/if}
		</div>

		<div>
			<label for="em-subj" class="block text-xs font-medium text-slate-400 mb-1">Sujet</label>
			<input
				id="em-subj"
				type="text"
				required
				bind:value={subject}
				class="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white"
			/>
		</div>

		<div>
			<label for="em-html" class="block text-xs font-medium text-slate-400 mb-1">Contenu HTML</label>
			<textarea
				id="em-html"
				rows="5"
				required
				bind:value={htmlContent}
				class="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white font-mono"
			></textarea>
		</div>

		<button
			type="submit"
			disabled={sending}
			class="px-5 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-sm font-semibold disabled:opacity-50"
		>
			{sending ? 'Envoi...' : 'Envoyer'}
		</button>
	</form>

	<AdminDataTable
		title="File d'attente ({data.queue.length})"
		empty={data.queue.length === 0}
		emptyMessage="Aucun email dans la file."
	>
		{#snippet head()}
			<tr>
				<th class="px-5 py-3.5">Destinataire</th>
				<th class="px-5 py-3.5">Sujet</th>
				<th class="px-5 py-3.5">Statut</th>
				<th class="px-5 py-3.5">Date</th>
				<th class="px-5 py-3.5 text-right">Action</th>
			</tr>
		{/snippet}

		{#snippet body()}
			{#each data.queue as item (item.id)}
				<tr class="hover:bg-slate-800/30">
					<td class="px-5 py-3.5 text-sm text-white">{item.to}</td>
					<td class="px-5 py-3.5 text-xs text-slate-300 max-w-xs truncate">{item.subject}</td>
					<td class="px-5 py-3.5">
						<AdminStatusBadge status={item.status} />
					</td>
					<td class="px-5 py-3.5 text-xs text-slate-400 whitespace-nowrap">
						{formatDate(item.sentAt || item.scheduledFor || item.createdAt)}
					</td>
					<td class="px-5 py-3.5 text-right whitespace-nowrap">
						{#if item.status === 'PENDING' || item.status === 'QUEUED'}
							<button
								type="button"
								onclick={() => cancelQueuedEmail(item.id)}
								class="px-3 py-1 rounded-lg bg-rose-500/15 text-rose-300 text-xs font-medium"
							>
								Annuler
							</button>
						{/if}
					</td>
				</tr>
			{/each}
		{/snippet}
	</AdminDataTable>
</div>

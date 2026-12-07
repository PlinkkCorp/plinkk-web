<script lang="ts">
	import { onMount } from 'svelte';
	import { invalidateAll } from '$app/navigation';
	import { Button, EmptyState, FilterPills, FormInput, Modal } from '@kotbo/ui';
	import PageHeader from '$lib/components/PageHeader.svelte';
	import { toast } from '$lib/stores/toast.svelte';

	let { data } = $props();

	function safeHref(raw: string): string {
		try {
			const parsed = new URL(raw);
			return parsed.protocol === 'http:' || parsed.protocol === 'https:' ? raw : '#';
		} catch {
			return raw.startsWith('/') ? raw : '#';
		}
	}

	type FilterType = 'all' | 'admin' | 'patch-note' | 'bug-response';
	let activeFilter = $state<FilterType>('all');
	let hiddenIds = $state<string[]>([]);
	let busyId = $state<string | null>(null);
	let markingAll = $state(false);

	// Bug ticket modal state
	let ticketModalOpen = $state(false);
	let ticketLoading = $state(false);
	let ticketTitle = $state('');
	let ticketId = $state<string | null>(null);
	let ticketMessages = $state<Array<{ id: string; from: string; message: string; createdAt: string }>>([]);
	let ticketReply = $state('');
	let ticketSending = $state(false);

	const visibleItems = $derived(
		data.inboxItems.filter((item) => {
			if (hiddenIds.includes(item.id)) return false;
			if (activeFilter !== 'all' && item.type !== activeFilter) return false;
			return true;
		})
	);

	onMount(() => {
		try {
			const raw = localStorage.getItem('plinkk_hidden_inbox_items');
			if (raw) hiddenIds = JSON.parse(raw);
		} catch {
			hiddenIds = [];
		}

		if (data.openTicketId) {
			openBugTicket(data.openTicketId, `Ticket #${data.openTicketId.slice(-8)}`);
		}
	});

	function hideItemLocally(id: string) {
		if (!hiddenIds.includes(id)) {
			hiddenIds = [...hiddenIds, id];
			try {
				localStorage.setItem('plinkk_hidden_inbox_items', JSON.stringify(hiddenIds));
			} catch {
				// ignore storage errors
			}
		}
	}

	async function toggleRead(id: string, type: string) {
		busyId = id;
		try {
			const res = await fetch(`/api/me/inbox/${encodeURIComponent(id)}/read`, {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ itemType: type === 'bug-response' ? 'announcement' : type })
			});
			if (!res.ok) throw new Error('Erreur');
			await invalidateAll();
		} catch {
			toast.show('Impossible de mettre à jour le statut', 'error');
		} finally {
			busyId = null;
		}
	}

	async function hideNotification(id: string, type: string, isRead: boolean) {
		hideItemLocally(id);
		if (!isRead) {
			fetch(`/api/me/inbox/${encodeURIComponent(id)}/read`, {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ itemType: type === 'bug-response' ? 'announcement' : type })
			}).catch(() => {});
		}
		toast.show('Notification masquée', 'info');
	}

	async function markAllRead() {
		markingAll = true;
		try {
			const res = await fetch('/api/me/inbox/read-all', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' }
			});
			if (!res.ok) throw new Error('Erreur');
			toast.show('Tout a été marqué comme lu', 'success');
			await invalidateAll();
		} catch {
			toast.show('Erreur lors de la mise à jour', 'error');
		} finally {
			markingAll = false;
		}
	}

	async function openBugTicket(id: string, title: string) {
		ticketId = id;
		ticketTitle = title;
		ticketModalOpen = true;
		ticketLoading = true;
		ticketMessages = [];
		try {
			const res = await fetch(`/api/me/bug-reports/${encodeURIComponent(id)}`);
			if (!res.ok) throw new Error('Ticket introuvable');
			const json = await res.json();
			const report = json.bugReport;
			if (report?.title) ticketTitle = report.title;
			ticketMessages = (report?.conversation?.messages || []).map((m: any) => ({
				id: m.id,
				from: m.from,
				message: m.message,
				createdAt: m.createdAt
			}));
		} catch {
			toast.show('Impossible de charger le ticket', 'error');
		} finally {
			ticketLoading = false;
		}
	}

	async function sendTicketReply(e: SubmitEvent) {
		e.preventDefault();
		if (!ticketId || !ticketReply.trim() || ticketSending) return;
		ticketSending = true;
		try {
			const res = await fetch(`/api/me/bug-reports/${encodeURIComponent(ticketId)}/respond`, {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ message: ticketReply.trim() })
			});
			if (!res.ok) throw new Error('Erreur');
			ticketMessages = [
				...ticketMessages,
				{
					id: `local-${Date.now()}`,
					from: 'user',
					message: ticketReply.trim(),
					createdAt: new Date().toISOString()
				}
			];
			ticketReply = '';
			toast.show('Réponse envoyée', 'success');
		} catch {
			toast.show("Erreur lors de l'envoi", 'error');
		} finally {
			ticketSending = false;
		}
	}

	function priorityBadgeClass(priority?: string | null) {
		if (priority === 'URGENT') return 'bg-red-500/20 text-red-300 border-red-500/40';
		if (priority === 'NORMAL') return 'bg-blue-500/20 text-blue-300 border-blue-500/40';
		return 'bg-slate-700/60 text-slate-300 border-slate-600/50';
	}

	function formatDate(iso: string) {
		return new Date(iso).toLocaleString('fr-FR', { dateStyle: 'medium', timeStyle: 'short' });
	}
</script>

<svelte:head>
	<title>Inbox — Plinkk</title>
</svelte:head>

<div class="space-y-6 min-w-0">
	<PageHeader
		title="Inbox"
		subtitle="Messages de l'équipe, patch notes et retours sur vos signalements."
	>
		{#snippet actions()}
			<Button
				variant="secondary"
				size="sm"
				onclick={markAllRead}
				loading={markingAll}
				disabled={markingAll}
			>
				{markingAll ? 'Mise à jour...' : 'Tout marquer lu'}
			</Button>
		{/snippet}
	</PageHeader>

	<!-- Filters -->
	<FilterPills
		options={[
			{ value: 'all', label: 'Tous' },
			{ value: 'admin', label: 'Admin' },
			{ value: 'patch-note', label: 'Patch notes' },
			{ value: 'bug-response', label: 'Retours bugs' }
		]}
		value={activeFilter}
		onchange={(v) => (activeFilter = v as FilterType)}
		label="Filtrer les notifications"
	/>

	<!-- List -->
	<section class="space-y-3">
		{#if visibleItems.length === 0}
			<EmptyState
				icon="mailopen"
				title="Inbox vide"
				description="Votre inbox est vide pour le moment."
			/>
		{:else}
			{#each visibleItems as item (item.id)}
				<article
					class="rounded-2xl border p-5 transition-all {item.isRead
						? 'bg-slate-900 border-slate-800 hover:border-slate-700'
						: 'bg-violet-950/20 border-violet-500/50 hover:border-violet-400/70'}"
				>
					<div class="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
						<div class="min-w-0 flex-1">
							<div class="flex items-center gap-2 mb-2 flex-wrap">
								{#if !item.isRead}
									<span class="inline-block w-2 h-2 rounded-full bg-violet-500 shrink-0"></span>
								{/if}
								<span
									class="text-[10px] uppercase tracking-wider font-bold px-2 py-0.5 rounded-full border border-slate-700 bg-slate-800 text-slate-300"
								>
									{item.type}
								</span>
								<span
									class="text-[10px] uppercase tracking-wider font-bold px-2 py-0.5 rounded-full border {priorityBadgeClass(
										item.priority
									)}"
								>
									{item.priority || 'NORMAL'}
								</span>
								<span class="text-xs text-slate-500">{formatDate(item.createdAt)}</span>
							</div>

							<h2 class="text-white font-semibold text-base break-words">{item.title}</h2>
							<p class="text-sm text-slate-300 mt-1 whitespace-pre-wrap break-words">{item.text}</p>

							<div class="flex flex-wrap gap-3 mt-3">
								{#if item.type === 'bug-response'}
									<button
										type="button"
										onclick={() => openBugTicket(item.id, item.title)}
										class="inline-flex text-xs text-violet-300 hover:text-violet-200 font-semibold"
									>
										Ouvrir le ticket →
									</button>
								{/if}
								{#if item.link}
									<a href={safeHref(item.link)} class="inline-flex text-xs text-violet-300 hover:text-violet-200">
										Voir le détail →
									</a>
								{/if}
							</div>
						</div>

						<div class="flex flex-wrap sm:flex-col items-center sm:items-end gap-2 shrink-0">
							<Button
								variant="secondary"
								size="sm"
								disabled={busyId === item.id}
								onclick={() => toggleRead(item.id, item.type)}
							>
								{item.isRead ? 'Marquer non lu' : 'Marquer lu'}
							</Button>
							<Button
								variant="ghost"
								size="sm"
								icon="delete"
								title="Masquer cette notification"
								aria-label="Masquer cette notification"
								onclick={() => hideNotification(item.id, item.type, item.isRead)}
							/>
						</div>
					</div>
				</article>
			{/each}
		{/if}
	</section>
</div>

<Modal
	bind:open={ticketModalOpen}
	title={ticketTitle || 'Ticket'}
	size="md"
	onClose={() => (ticketModalOpen = false)}
>
	{#if ticketLoading}
		<div class="py-8 text-center text-sm text-slate-400">Chargement de la conversation...</div>
	{:else}
		<div class="space-y-3 max-h-80 overflow-y-auto pr-1">
			{#if ticketMessages.length === 0}
				<p class="text-sm text-slate-400 text-center py-4">Aucun message dans ce ticket.</p>
			{:else}
				{#each ticketMessages as msg (msg.id)}
					<div
						class="p-3 rounded-xl text-sm {msg.from === 'user'
							? 'bg-violet-600/20 border border-violet-500/30 ml-6 text-slate-100'
							: 'bg-slate-800/80 border border-slate-700 mr-6 text-slate-200'}"
					>
						<div class="flex items-center justify-between gap-2 mb-1">
							<span class="text-[10px] font-bold uppercase tracking-wider text-slate-400">
								{msg.from === 'user' ? 'Vous' : 'Équipe Plinkk'}
							</span>
							<span class="text-[10px] text-slate-500">{formatDate(msg.createdAt)}</span>
						</div>
						<p class="whitespace-pre-wrap break-words">{msg.message}</p>
					</div>
				{/each}
			{/if}
		</div>

		<form onsubmit={sendTicketReply} class="mt-4 flex gap-2">
			<FormInput
				type="text"
				bind:value={ticketReply}
				placeholder="Écrire une réponse..."
				className="flex-1 min-w-0"
			/>
			<Button
				type="submit"
				variant="primary"
				loading={ticketSending}
				disabled={ticketSending || !ticketReply.trim()}
			>
				{ticketSending ? '...' : 'Envoyer'}
			</Button>
		</form>
	{/if}
</Modal>

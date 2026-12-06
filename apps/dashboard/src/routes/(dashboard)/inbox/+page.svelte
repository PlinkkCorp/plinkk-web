<script lang="ts">
	import { onMount } from 'svelte';
	import { invalidateAll } from '$app/navigation';
	import PageHeader from '$lib/components/PageHeader.svelte';
	import Modal from '$lib/components/Modal.svelte';
	import { toast } from '$lib/stores/toast.svelte';

	let { data } = $props();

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

<div class="space-y-6">
	<PageHeader
		title="Inbox"
		subtitle="Messages de l'équipe, patch notes et retours sur vos signalements."
	>
		{#snippet actions()}
			<button
				type="button"
				onclick={markAllRead}
				disabled={markingAll}
				class="px-4 py-2.5 rounded-xl text-xs font-semibold bg-slate-800 text-slate-200 hover:bg-slate-700 border border-slate-700 transition-colors disabled:opacity-50"
			>
				{markingAll ? 'Mise à jour...' : 'Tout marquer lu'}
			</button>
		{/snippet}
	</PageHeader>

	<!-- Filters -->
	<div class="flex flex-wrap gap-2">
		{#each [
			{ key: 'all', label: 'Tous' },
			{ key: 'admin', label: 'Admin' },
			{ key: 'patch-note', label: 'Patch notes' },
			{ key: 'bug-response', label: 'Retours bugs' }
		] as f (f.key)}
			<button
				type="button"
				onclick={() => (activeFilter = f.key as FilterType)}
				class="px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors {activeFilter ===
				f.key
					? 'bg-violet-500/15 text-violet-300 border-violet-500/30'
					: 'bg-slate-900 text-slate-300 border-slate-800 hover:bg-slate-800'}"
			>
				{f.label}
			</button>
		{/each}
	</div>

	<!-- List -->
	<section class="space-y-3">
		{#if visibleItems.length === 0}
			<div class="bg-slate-900 border border-slate-800 rounded-2xl p-10 text-center text-slate-400">
				Votre inbox est vide pour le moment.
			</div>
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
									<a href={item.link} class="inline-flex text-xs text-violet-300 hover:text-violet-200">
										Voir le détail →
									</a>
								{/if}
							</div>
						</div>

						<div class="flex sm:flex-col items-center sm:items-end gap-2 shrink-0">
							<button
								type="button"
								disabled={busyId === item.id}
								onclick={() => toggleRead(item.id, item.type)}
								class="px-3 py-1.5 rounded-lg text-[11px] font-semibold bg-slate-800 text-slate-300 border border-slate-700 hover:bg-slate-700 transition-colors disabled:opacity-50"
							>
								{item.isRead ? 'Marquer non lu' : 'Marquer lu'}
							</button>
							<button
								type="button"
								onclick={() => hideNotification(item.id, item.type, item.isRead)}
								class="p-1.5 rounded-md text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
								title="Masquer cette notification"
							>
								<svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
									<path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M10 11v6M14 11v6" />
								</svg>
							</button>
						</div>
					</div>
				</article>
			{/each}
		{/if}
	</section>
</div>

<Modal
	open={ticketModalOpen}
	title={ticketTitle || 'Ticket'}
	maxWidth="max-w-lg"
	onclose={() => (ticketModalOpen = false)}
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
			<input
				type="text"
				bind:value={ticketReply}
				placeholder="Écrire une réponse..."
				class="flex-1 min-w-0 px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-violet-500"
			/>
			<button
				type="submit"
				disabled={ticketSending || !ticketReply.trim()}
				class="px-4 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-sm font-semibold disabled:opacity-50"
			>
				{ticketSending ? '...' : 'Envoyer'}
			</button>
		</form>
	{/if}
</Modal>

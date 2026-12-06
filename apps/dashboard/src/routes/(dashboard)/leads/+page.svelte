<script lang="ts">
	import { invalidateAll } from '$app/navigation';
	import PageHeader from '$lib/components/PageHeader.svelte';
	import Modal from '$lib/components/Modal.svelte';
	import { toast } from '$lib/stores/toast.svelte';

	let { data } = $props();

	let searchQuery = $state('');
	let selectedLinkId = $state('');
	let leadToDelete = $state<string | null>(null);
	let deleting = $state(false);

	const linkOptions = $derived.by(() => {
		const map = new Map<string, string>();
		for (const lead of data.leads) {
			if (lead.linkInfo && !map.has(lead.linkInfo.id)) {
				map.set(lead.linkInfo.id, lead.linkInfo.text || 'Formulaire');
			}
		}
		return Array.from(map.entries()).map(([id, label]) => ({ id, label }));
	});

	const filteredLeads = $derived.by(() => {
		const q = searchQuery.toLowerCase().trim();
		return data.leads.filter((lead) => {
			if (selectedLinkId && lead.linkInfo?.id !== selectedLinkId) return false;
			if (!q) return true;
			const haystack = [
				lead.leadName,
				lead.leadEmail,
				lead.leadMessage,
				lead.linkInfo?.text || ''
			]
				.join(' ')
				.toLowerCase();
			return haystack.includes(q);
		});
	});

	function exportCsv() {
		const esc = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
		const csvRows = [['Date', 'Formulaire', 'Nom', 'Email', 'Message'].map(esc).join(',')];

		for (const lead of filteredLeads) {
			csvRows.push(
				[
					formatDate(lead.createdAt),
					lead.linkInfo?.text || 'Supprimé',
					lead.leadName || '',
					lead.leadEmail || '',
					lead.leadMessage || ''
				]
					.map(esc)
					.join(',')
			);
		}

		const blob = new Blob([csvRows.join('\r\n')], { type: 'text/csv;charset=utf-8' });
		const url = URL.createObjectURL(blob);
		const a = document.createElement('a');
		a.href = url;
		a.download = `plinkk-leads-${new Date().toISOString().slice(0, 10)}.csv`;
		document.body.appendChild(a);
		a.click();
		a.remove();
		setTimeout(() => URL.revokeObjectURL(url), 2000);
		toast.show('Export CSV téléchargé', 'success');
	}

	async function confirmDelete() {
		if (!leadToDelete || deleting) return;
		deleting = true;
		try {
			const res = await fetch(`/leads/api/${encodeURIComponent(leadToDelete)}`, {
				method: 'DELETE',
				credentials: 'same-origin'
			});
			if (!res.ok) throw new Error('Erreur');
			toast.show('Soumission supprimée', 'success');
			leadToDelete = null;
			await invalidateAll();
		} catch {
			toast.show('Erreur lors de la suppression', 'error');
		} finally {
			deleting = false;
		}
	}

	function formatDate(iso: string) {
		return new Date(iso).toLocaleDateString('fr-FR', {
			day: 'numeric',
			month: 'short',
			year: 'numeric'
		});
	}

	function formatTime(iso: string) {
		return new Date(iso).toLocaleTimeString('fr-FR', {
			hour: '2-digit',
			minute: '2-digit'
		});
	}
</script>

<svelte:head>
	<title>Soumissions — Plinkk</title>
</svelte:head>

<div class="space-y-6 sm:space-y-8">
	<PageHeader
		title="Soumissions"
		subtitle="Consultez les réponses reçues via vos formulaires de contact."
	>
		{#snippet actions()}
			<span class="px-3 py-1.5 rounded-xl bg-slate-800 text-slate-300 text-xs font-bold border border-slate-700">
				{filteredLeads.length} / {data.leads.length}
			</span>
			<button
				type="button"
				onclick={exportCsv}
				class="flex items-center gap-2 px-4 py-2.5 bg-slate-800 text-white text-sm font-medium rounded-xl hover:bg-slate-700 border border-slate-700 transition-colors"
			>
				<svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
					<path
						stroke-linecap="round"
						stroke-linejoin="round"
						stroke-width="2"
						d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
					/>
				</svg>
				CSV
			</button>
		{/snippet}
	</PageHeader>

	<!-- Search & Filter -->
	<div class="bg-slate-900/60 border border-slate-800 rounded-3xl p-5 sm:p-6">
		<div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
			<div class="sm:col-span-2">
				<label for="fSearch" class="text-sm text-slate-400 mb-2 block font-medium">Recherche</label>
				<input
					id="fSearch"
					type="text"
					bind:value={searchQuery}
					placeholder="Nom, email, message..."
					class="w-full px-4 py-3 rounded-xl bg-slate-950 border border-slate-800 text-white placeholder-slate-600 focus:border-violet-500 transition-all outline-none"
				/>
			</div>
			<div>
				<label for="fLink" class="text-sm text-slate-400 mb-2 block font-medium">Formulaire</label>
				<select
					id="fLink"
					bind:value={selectedLinkId}
					class="w-full px-4 py-3 rounded-xl bg-slate-950 border border-slate-800 text-white focus:border-violet-500 transition-all outline-none"
				>
					<option value="">Tous</option>
					{#each linkOptions as opt (opt.id)}
						<option value={opt.id}>{opt.label}</option>
					{/each}
				</select>
			</div>
		</div>
	</div>

	<!-- Leads List / Table -->
	<div class="bg-slate-900/60 border border-slate-800 rounded-3xl overflow-hidden">
		<div class="p-5 sm:p-6 border-b border-slate-800 bg-slate-900/50">
			<h2 class="font-bold text-white text-lg sm:text-xl">Détail des soumissions</h2>
		</div>

		{#if filteredLeads.length === 0}
			<div class="p-12 text-center">
				<p class="text-slate-400 font-medium">Aucune soumission trouvée.</p>
				<p class="text-slate-600 text-sm mt-1">Les réponses à vos formulaires apparaîtront ici.</p>
			</div>
		{:else}
			<!-- Mobile cards -->
			<div class="divide-y divide-slate-800 md:hidden">
				{#each filteredLeads as lead (lead.id)}
					<div class="p-4 space-y-2.5">
						<div class="flex items-start justify-between gap-3">
							<div class="min-w-0">
								<div class="flex items-center gap-2 flex-wrap">
									<span class="font-semibold text-white text-sm">{lead.leadName || 'Sans nom'}</span>
									{#if lead.linkInfo}
										<span class="px-2 py-0.5 bg-violet-500/10 text-violet-400 rounded-lg text-[11px] font-bold border border-violet-500/20">
											{lead.linkInfo.text || 'Formulaire'}
										</span>
									{:else}
										<span class="text-slate-500 text-xs italic">Supprimé</span>
									{/if}
								</div>
								{#if lead.leadEmail}
									<a href="mailto:{lead.leadEmail}" class="text-xs text-violet-400 hover:underline block mt-0.5 truncate">
										{lead.leadEmail}
									</a>
								{/if}
							</div>
							<button
								type="button"
								onclick={() => (leadToDelete = lead.id)}
								class="p-2 rounded-lg bg-slate-800 hover:bg-rose-500/20 text-slate-400 hover:text-rose-400 transition-colors shrink-0"
								title="Supprimer"
							>
								<svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
									<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
								</svg>
							</button>
						</div>
						{#if lead.leadMessage}
							<p class="text-sm text-slate-300 break-words">{lead.leadMessage}</p>
						{/if}
						<p class="text-[11px] text-slate-500">
							{formatDate(lead.createdAt)} · {formatTime(lead.createdAt)}
						</p>
					</div>
				{/each}
			</div>

			<!-- Desktop table -->
			<div class="hidden md:block overflow-x-auto">
				<table class="w-full text-left border-collapse">
					<thead>
						<tr class="border-b border-slate-800 text-[10px] uppercase tracking-wider text-slate-500 bg-slate-950/50">
							<th class="p-4 font-bold">Date</th>
							<th class="p-4 font-bold">Formulaire</th>
							<th class="p-4 font-bold">Nom</th>
							<th class="p-4 font-bold">Email</th>
							<th class="p-4 font-bold">Message</th>
							<th class="p-4 font-bold text-right">Actions</th>
						</tr>
					</thead>
					<tbody class="divide-y divide-slate-800/50">
						{#each filteredLeads as lead (lead.id)}
							<tr class="hover:bg-slate-800/30 transition-colors">
								<td class="p-4 text-sm text-slate-300 whitespace-nowrap">
									<div class="flex flex-col">
										<span class="font-medium">{formatDate(lead.createdAt)}</span>
										<span class="text-[10px] text-slate-500">{formatTime(lead.createdAt)}</span>
									</div>
								</td>
								<td class="p-4">
									{#if lead.linkInfo}
										<span class="px-2.5 py-1 bg-violet-500/10 text-violet-400 rounded-lg text-xs font-bold border border-violet-500/20">
											{lead.linkInfo.text || 'Formulaire'}
										</span>
									{:else}
										<span class="text-slate-500 text-xs italic">Supprimé</span>
									{/if}
								</td>
								<td class="p-4 text-sm text-slate-200 font-medium">{lead.leadName || '-'}</td>
								<td class="p-4 text-sm">
									{#if lead.leadEmail}
										<a href="mailto:{lead.leadEmail}" class="text-violet-400 hover:text-violet-300 underline">
											{lead.leadEmail}
										</a>
									{:else}
										<span class="text-slate-500">-</span>
									{/if}
								</td>
								<td class="p-4 text-sm text-slate-300 max-w-xs">
									<span class="line-clamp-2 break-words">{lead.leadMessage || '-'}</span>
								</td>
								<td class="p-4 text-right">
									<button
										type="button"
										onclick={() => (leadToDelete = lead.id)}
										class="p-2 bg-slate-800 hover:bg-rose-500/20 text-slate-400 hover:text-rose-400 rounded-lg transition-all inline-flex items-center justify-center"
										title="Supprimer"
									>
										<svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
											<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
										</svg>
									</button>
								</td>
							</tr>
						{/each}
					</tbody>
				</table>
			</div>
		{/if}
	</div>
</div>

<Modal
	open={leadToDelete !== null}
	title="Supprimer cette soumission"
	onclose={() => (leadToDelete = null)}
>
	<p class="text-sm text-slate-300">
		Voulez-vous vraiment supprimer cette soumission ? Cette action est irréversible.
	</p>
	{#snippet footer()}
		<button
			type="button"
			onclick={() => (leadToDelete = null)}
			class="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-sm font-medium"
		>
			Annuler
		</button>
		<button
			type="button"
			disabled={deleting}
			onclick={confirmDelete}
			class="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-sm font-semibold disabled:opacity-50"
		>
			{deleting ? 'Suppression...' : 'Supprimer'}
		</button>
	{/snippet}
</Modal>

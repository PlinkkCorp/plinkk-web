<script lang="ts">
	import { invalidateAll } from '$app/navigation';
	import { Button, ConfirmModal, EmptyState, FormInput, FormSelect, SectionCard } from '@kotbo/ui';
	import PageHeader from '$lib/components/PageHeader.svelte';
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

<div class="space-y-6 sm:space-y-8 min-w-0">
	<PageHeader
		title="Soumissions"
		subtitle="Consultez les réponses reçues via vos formulaires de contact."
	>
		{#snippet actions()}
			<span class="px-3 py-1.5 rounded-xl bg-slate-800 text-slate-300 text-xs font-bold border border-slate-700">
				{filteredLeads.length} / {data.leads.length}
			</span>
			<Button variant="secondary" icon="cloud_download" onclick={exportCsv}>
				CSV
			</Button>
		{/snippet}
	</PageHeader>

	<!-- Search & Filter -->
	<SectionCard>
		<div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
			<div class="sm:col-span-2">
				<label for="fSearch" class="text-sm text-slate-400 mb-2 block font-medium">Recherche</label>
				<FormInput
					id="fSearch"
					type="text"
					bind:value={searchQuery}
					placeholder="Nom, email, message..."
					icon="search"
				/>
			</div>
			<div>
				<label for="fLink" class="text-sm text-slate-400 mb-2 block font-medium">Formulaire</label>
				<FormSelect id="fLink" bind:value={selectedLinkId}>
					<option value="">Tous</option>
					{#each linkOptions as opt (opt.id)}
						<option value={opt.id}>{opt.label}</option>
					{/each}
				</FormSelect>
			</div>
		</div>
	</SectionCard>

	<!-- Leads List / Table -->
	<SectionCard title="Détail des soumissions" flush>
		{#if filteredLeads.length === 0}
			<EmptyState
				icon="mail"
				title="Aucune soumission trouvée"
				description="Les réponses à vos formulaires apparaîtront ici."
			/>
		{:else}
			<!-- Mobile cards -->
			<div class="divide-y divide-slate-800 md:hidden">
				{#each filteredLeads as lead (lead.id)}
					<div class="p-4 space-y-2.5">
						<div class="flex items-start justify-between gap-3">
							<div class="min-w-0 flex-1">
								<div class="flex items-center gap-2 flex-wrap">
									<span class="font-semibold text-white text-sm break-words">{lead.leadName || 'Sans nom'}</span>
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
							<Button
								variant="ghost"
								size="sm"
								icon="delete"
								title="Supprimer"
								aria-label="Supprimer"
								onclick={() => (leadToDelete = lead.id)}
							/>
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
									<Button
										variant="ghost"
										size="sm"
										icon="delete"
										title="Supprimer"
										aria-label="Supprimer"
										onclick={() => (leadToDelete = lead.id)}
									/>
								</td>
							</tr>
						{/each}
					</tbody>
				</table>
			</div>
		{/if}
	</SectionCard>
</div>

<ConfirmModal
	open={leadToDelete !== null}
	title="Supprimer cette soumission"
	description="Voulez-vous vraiment supprimer cette soumission ? Cette action est irréversible."
	variant="danger"
	confirmLabel="Supprimer"
	cancelLabel="Annuler"
	loading={deleting}
	onConfirm={confirmDelete}
	onCancel={() => (leadToDelete = null)}
/>

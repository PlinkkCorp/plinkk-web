<script lang="ts">
	import { tick } from 'svelte';
	import { invalidateAll } from '$app/navigation';
	import PageHeader from '$lib/components/PageHeader.svelte';
	import StatCard from '$lib/components/StatCard.svelte';
	import Modal from '$lib/components/Modal.svelte';
	import { toast } from '$lib/stores/toast.svelte';

	let { data } = $props();

	let createModalOpen = $state(false);
	let linkType = $state<'RANDOM' | 'CUSTOM'>('RANDOM');
	let linkSlug = $state('');
	let creating = $state(false);

	let selectedLinkId = $state<string | null>(null);
	let chartCanvas = $state<HTMLCanvasElement | null>(null);
	let chartInstance: any = null;

	const totalClicks = $derived(data.affiliateLinks.reduce((acc, l) => acc + (l.clicks || 0), 0));
	const selectedLink = $derived(data.affiliateLinks.find((l) => l.id === selectedLinkId) ?? null);

	function copyLink(slug: string) {
		navigator.clipboard?.writeText(`${data.publicUrl}/a/${slug}`);
		toast.show('Lien copié !', 'success');
	}

	async function handleCreateLink(e: SubmitEvent) {
		e.preventDefault();
		if (creating) return;
		creating = true;
		try {
			const res = await fetch('/partnership/links', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					type: linkType,
					slug: linkType === 'CUSTOM' ? linkSlug.trim() : undefined
				})
			});
			if (!res.ok) {
				const err = await res.json().catch(() => ({}));
				throw new Error(err.error || 'Erreur lors de la création');
			}
			toast.show('Lien affilié créé', 'success');
			createModalOpen = false;
			linkSlug = '';
			await invalidateAll();
		} catch (err) {
			toast.show(err instanceof Error ? err.message : 'Erreur lors de la création', 'error');
		} finally {
			creating = false;
		}
	}

	async function openStats(linkId: string) {
		selectedLinkId = linkId;
		await tick();
		if (!chartCanvas) return;
		const ChartCtor = typeof window !== 'undefined' ? (window as any).Chart : null;
		if (!ChartCtor) return;

		if (chartInstance) {
			chartInstance.destroy();
			chartInstance = null;
		}

		const link = data.affiliateLinks.find((l) => l.id === linkId);
		const stats = link?.stats || [];
		const ctx = chartCanvas.getContext('2d');
		if (!ctx) return;

		chartInstance = new ChartCtor(ctx, {
			type: 'line',
			data: {
				labels: stats.map((d) => d.date),
				datasets: [
					{
						label: 'Clics',
						data: stats.map((d) => d.count),
						borderColor: '#f59e0b',
						backgroundColor: 'rgba(245, 158, 11, 0.1)',
						fill: true,
						tension: 0.4
					}
				]
			},
			options: {
				responsive: true,
				maintainAspectRatio: false,
				plugins: { legend: { display: false } },
				scales: {
					y: {
						beginAtZero: true,
						grid: { color: 'rgba(255, 255, 255, 0.05)' },
						ticks: { color: '#64748b' }
					},
					x: {
						grid: { display: false },
						ticks: { color: '#64748b' }
					}
				}
			}
		});
	}

	function closeStats() {
		if (chartInstance) {
			chartInstance.destroy();
			chartInstance = null;
		}
		selectedLinkId = null;
	}
</script>

<svelte:head>
	<title>Gestion Partenariat — Plinkk</title>
	<script src="https://cdn.jsdelivr.net/npm/chart.js"></script>
</svelte:head>

<div class="space-y-8">
	<PageHeader
		title="Partenariat"
		subtitle="Gérez vos liens d'affiliation et suivez vos performances."
	>
		{#snippet actions()}
			{#if data.isStaff}
				<button
					type="button"
					onclick={() => (createModalOpen = true)}
					class="px-5 py-2.5 bg-gradient-to-r from-amber-500 to-orange-600 text-white font-bold text-sm rounded-xl shadow-lg hover:shadow-amber-500/20 transition-all"
				>
					Créer un lien
				</button>
			{/if}
		{/snippet}
	</PageHeader>

	<!-- Stats Overview -->
	<div class="grid grid-cols-1 md:grid-cols-3 gap-6">
		<StatCard label="Total Clics" value={totalClicks} iconBg="bg-amber-500/10" iconColor="text-amber-400" />
		<StatCard label="Liens Actifs" value={data.affiliateLinks.length} iconBg="bg-violet-500/10" iconColor="text-violet-400" />
		<StatCard label="Statut Partenaire" value="Actif" iconBg="bg-emerald-500/10" iconColor="text-emerald-400" />
	</div>

	<!-- Affiliate Links Table -->
	<div class="bg-slate-900/50 border border-slate-800 rounded-3xl overflow-hidden">
		<div class="p-6 border-b border-slate-800 flex items-center justify-between">
			<h2 class="font-bold text-white text-xl">Vos Liens Affiliés</h2>
		</div>

		{#if data.affiliateLinks.length === 0}
			<div class="p-12 text-center text-slate-500 italic">
				Aucun lien affilié créé pour le moment.
			</div>
		{:else}
			<div class="overflow-x-auto">
				<table class="w-full text-left border-collapse">
					<thead>
						<tr class="border-b border-slate-800 text-[10px] uppercase tracking-wider text-slate-500 bg-slate-950/50">
							<th class="p-4 font-bold">Slug</th>
							<th class="p-4 font-bold">Type</th>
							<th class="p-4 font-bold">Lien de redirection</th>
							<th class="p-4 font-bold text-right">Clics</th>
							<th class="p-4 font-bold text-right">Actions</th>
						</tr>
					</thead>
					<tbody class="divide-y divide-slate-800/50">
						{#each data.affiliateLinks as link (link.id)}
							<tr class="hover:bg-slate-800/30 transition-colors">
								<td class="p-4">
									<code class="px-2 py-1 bg-amber-500/10 text-amber-400 rounded-lg text-sm font-mono">
										{link.slug}
									</code>
								</td>
								<td class="p-4">
									<span
										class="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase {link.type === 'CUSTOM'
											? 'bg-violet-500/10 text-violet-400 border border-violet-500/20'
											: 'bg-slate-800 text-slate-400'}"
									>
										{link.type}
									</span>
								</td>
								<td class="p-4">
									<div class="flex items-center gap-2">
										<span class="text-slate-400 text-sm truncate max-w-[240px]">
											{data.publicUrl}/a/{link.slug}
										</span>
										<button
											type="button"
											onclick={() => copyLink(link.slug)}
											class="text-slate-500 hover:text-white transition-colors"
											title="Copier le lien"
										>
											<svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
												<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2v-1M8 5a2 2 0 002 2h2a2 2 0 002-2M8 5a2 2 0 012-2h2a2 2 0 012 2m0 0h2a2 2 0 012 2v3m2 4H10m0 0l3-3m-3 3l3 3" />
											</svg>
										</button>
									</div>
								</td>
								<td class="p-4 text-right font-bold text-white">{link.clicks}</td>
								<td class="p-4 text-right">
									<button
										type="button"
										onclick={() => openStats(link.id)}
										class="p-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg transition-colors"
										title="Voir les statistiques"
									>
										<svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
											<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2m0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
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

	{#if selectedLink}
		<div class="bg-slate-900/60 border border-slate-800 rounded-3xl p-6 sm:p-8">
			<div class="flex items-center justify-between mb-6">
				<h2 class="font-bold text-white text-xl">Statistiques — {selectedLink.slug}</h2>
				<button type="button" onclick={closeStats} class="text-sm text-slate-400 hover:text-white">
					Fermer
				</button>
			</div>
			<div class="h-72 w-full relative">
				<canvas bind:this={chartCanvas}></canvas>
			</div>
		</div>
	{/if}
</div>

<Modal
	open={createModalOpen}
	title="Créer un lien affilié"
	onclose={() => (createModalOpen = false)}
>
	<form onsubmit={handleCreateLink} class="space-y-4">
		<div>
			<label for="linkType" class="block text-sm font-medium text-slate-400 mb-2">Type de lien</label>
			<select
				id="linkType"
				bind:value={linkType}
				class="w-full px-4 py-3 bg-slate-800 border border-slate-700 rounded-xl text-white outline-none focus:border-amber-500"
			>
				<option value="RANDOM">Aléatoire</option>
				<option value="CUSTOM">Personnalisé (Slug)</option>
			</select>
		</div>

		{#if linkType === 'CUSTOM'}
			<div>
				<label for="linkSlug" class="block text-sm font-medium text-slate-400 mb-2">Slug souhaité</label>
				<input
					id="linkSlug"
					type="text"
					bind:value={linkSlug}
					placeholder="votre-slug"
					required
					class="w-full px-4 py-3 bg-slate-800 border border-slate-700 rounded-xl text-white outline-none focus:border-amber-500"
				/>
			</div>
		{/if}

		<div class="flex gap-3 pt-2">
			<button
				type="button"
				onclick={() => (createModalOpen = false)}
				class="flex-1 px-4 py-2.5 bg-slate-800 text-white font-semibold rounded-xl hover:bg-slate-700"
			>
				Annuler
			</button>
			<button
				type="submit"
				disabled={creating}
				class="flex-1 px-4 py-2.5 bg-gradient-to-r from-amber-500 to-orange-600 text-white font-semibold rounded-xl disabled:opacity-50"
			>
				{creating ? 'Création...' : 'Créer'}
			</button>
		</div>
	</form>
</Modal>

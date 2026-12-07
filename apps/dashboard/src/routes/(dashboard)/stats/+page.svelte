<script lang="ts">
	import { goto } from '$app/navigation';
	import { Button, FormInput, FormSelect, SectionCard, StatTile, Tabs } from '@kotbo/ui';
	import PageHeader from '$lib/components/PageHeader.svelte';
	import { toast } from '$lib/stores/toast.svelte';

	let { data } = $props();

	type StatsTab = 'overview' | 'trends' | 'links' | 'redirects' | 'qrcodes';
	let activeTab = $state<StatsTab>('overview');

	const plinkk = $derived(data.plinkk);
	const pages = $derived(data.pages);
	const links = $derived(data.links);
	const redirects = $derived(data.redirects);
	const qrCodes = $derived(data.qrCodes);

	const fmt = new Intl.NumberFormat('fr-FR');

	const avgPerLink = $derived(
		links.length > 0 ? Math.round(data.totalClicks / links.length) : 0
	);
	const topLink = $derived(links.length > 0 ? links[0] : null);

	// Links filters
	let linkSearch = $state('');
	let linkMinClicks = $state(0);
	let linkTopN = $state(10);

	const filteredLinks = $derived(
		links
			.filter((l) => {
				const q = linkSearch.trim().toLowerCase();
				const matchesQ =
					!q ||
					(l.title || '').toLowerCase().includes(q) ||
					(l.url || '').toLowerCase().includes(q);
				return matchesQ && (l.clicks || 0) >= linkMinClicks;
			})
			.slice(0, Math.max(1, linkTopN))
	);

	// Trends state
	const todayIso = new Date().toISOString().slice(0, 10);
	const thirtyAgoIso = new Date(Date.now() - 29 * 86400000).toISOString().slice(0, 10);
	let trendsFrom = $state(thirtyAgoIso);
	let trendsTo = $state(todayIso);
	let trendsGranularity = $state<'day' | 'hour'>('day');
	let trendsViews = $state<{ date: string; count: number }[]>([]);
	let trendsClicks = $state<{ date: string; count: number }[]>([]);
	let loadingTrends = $state(false);

	// Chart canvas refs
	let overviewCanvas: HTMLCanvasElement | undefined = $state();
	let trendsViewsCanvas: HTMLCanvasElement | undefined = $state();
	let trendsClicksCanvas: HTMLCanvasElement | undefined = $state();
	let linksCanvas: HTMLCanvasElement | undefined = $state();
	let redirectsCanvas: HTMLCanvasElement | undefined = $state();
	let qrCanvas: HTMLCanvasElement | undefined = $state();

	let chartLoaded = $state(false);

	function getChartCtor(): any {
		return typeof window !== 'undefined' ? (window as any).Chart : null;
	}

	function makeLineChart(
		canvas: HTMLCanvasElement,
		labels: string[],
		values: number[],
		label: string,
		color: string
	) {
		const ChartCtor = getChartCtor();
		if (!ChartCtor) return null;
		const ctx = canvas.getContext('2d');
		if (!ctx) return null;

		return new ChartCtor(ctx, {
			type: 'line',
			data: {
				labels,
				datasets: [
					{
						label,
						data: values,
						borderColor: color,
						backgroundColor: `${color}22`,
						fill: true,
						tension: 0.35,
						pointRadius: 2
					}
				]
			},
			options: {
				responsive: true,
				maintainAspectRatio: false,
				plugins: {
					legend: { display: false }
				},
				scales: {
					x: {
						grid: { display: false },
						ticks: { color: '#64748b', maxTicksLimit: 10, font: { size: 10 } }
					},
					y: {
						beginAtZero: true,
						grid: { color: 'rgba(255,255,255,0.05)' },
						ticks: { color: '#64748b', precision: 0, font: { size: 10 } }
					}
				}
			}
		});
	}

	$effect(() => {
		if (typeof window === 'undefined') return;
		if (getChartCtor()) {
			chartLoaded = true;
			return;
		}
		const interval = setInterval(() => {
			if (getChartCtor()) {
				chartLoaded = true;
				clearInterval(interval);
			}
		}, 100);
		return () => clearInterval(interval);
	});

	// Overview chart
	$effect(() => {
		if (!chartLoaded || activeTab !== 'overview' || !overviewCanvas) return;
		const chart = makeLineChart(
			overviewCanvas,
			data.viewsDaily30d.map((d) => d.date),
			data.viewsDaily30d.map((d) => d.count),
			'Vues',
			'#8b5cf6'
		);
		return () => chart?.destroy();
	});

	// Links bar chart
	$effect(() => {
		if (!chartLoaded || activeTab !== 'links' || !linksCanvas) return;
		const ChartCtor = getChartCtor();
		const ctx = linksCanvas.getContext('2d');
		if (!ChartCtor || !ctx) return;

		const chart = new ChartCtor(ctx, {
			type: 'bar',
			data: {
				labels: filteredLinks.map((l) => (l.title || l.url).slice(0, 24)),
				datasets: [
					{
						label: 'Clics',
						data: filteredLinks.map((l) => l.clicks || 0),
						backgroundColor: '#8b5cf6',
						borderRadius: 8
					}
				]
			},
			options: {
				responsive: true,
				maintainAspectRatio: false,
				plugins: { legend: { display: false } },
				scales: {
					x: { grid: { display: false }, ticks: { color: '#94a3b8', font: { size: 11 } } },
					y: {
						beginAtZero: true,
						grid: { color: 'rgba(255,255,255,0.05)' },
						ticks: { color: '#64748b', precision: 0 }
					}
				}
			}
		});
		return () => chart.destroy();
	});

	// Redirects chart
	$effect(() => {
		if (!chartLoaded || activeTab !== 'redirects' || !redirectsCanvas) return;
		const chart = makeLineChart(
			redirectsCanvas,
			data.redirectReturns.map((d) => d.date),
			data.redirectReturns.map((d) => d.count),
			'Clics redirections',
			'#06b6d4'
		);
		return () => chart?.destroy();
	});

	// QR chart
	$effect(() => {
		if (!chartLoaded || activeTab !== 'qrcodes' || !qrCanvas) return;
		const chart = makeLineChart(
			qrCanvas,
			data.qrScansDaily30d.map((d) => d.date),
			data.qrScansDaily30d.map((d) => d.count),
			'Scans QR',
			'#ec4899'
		);
		return () => chart?.destroy();
	});

	// Trends loader + charts
	async function loadTrends() {
		loadingTrends = true;
		try {
			const pidParam = plinkk?.id ? `&plinkkId=${encodeURIComponent(plinkk.id)}` : '';
			const [vRes, cRes] = await Promise.all([
				fetch(`/stats/views?from=${trendsFrom}&to=${trendsTo}&granularity=${trendsGranularity}${pidParam}`),
				fetch(`/stats/clicks?from=${trendsFrom}&to=${trendsTo}&granularity=${trendsGranularity}`)
			]);
			if (vRes.ok) {
				const vJson = await vRes.json();
				trendsViews = vJson.series || [];
			}
			if (cRes.ok) {
				const cJson = await cRes.json();
				trendsClicks = cJson.series || [];
			}
		} catch {
			toast.show('Erreur lors du chargement des tendances', 'error');
		} finally {
			loadingTrends = false;
		}
	}

	$effect(() => {
		if (activeTab === 'trends') {
			void loadTrends();
		}
	});

	$effect(() => {
		if (!chartLoaded || activeTab !== 'trends' || !trendsViewsCanvas) return;
		const chart = makeLineChart(
			trendsViewsCanvas,
			trendsViews.map((d) => d.date),
			trendsViews.map((d) => d.count),
			'Vues',
			'#8b5cf6'
		);
		return () => chart?.destroy();
	});

	$effect(() => {
		if (!chartLoaded || activeTab !== 'trends' || !trendsClicksCanvas) return;
		const chart = makeLineChart(
			trendsClicksCanvas,
			trendsClicks.map((d) => d.date),
			trendsClicks.map((d) => d.count),
			'Clics',
			'#ec4899'
		);
		return () => chart?.destroy();
	});

	function exportLinksCsv() {
		const rows = [['Titre', 'URL', 'Clics']];
		for (const l of links) {
			rows.push([
				`"${String(l.title || '').replace(/"/g, '""')}"`,
				`"${String(l.url || '').replace(/"/g, '""')}"`,
				String(l.clicks || 0)
			]);
		}
		const csv = rows.map((r) => r.join(',')).join('\n');
		const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
		const url = URL.createObjectURL(blob);
		const a = document.createElement('a');
		a.href = url;
		a.download = `plinkk-stats-${plinkk?.slug || 'all'}.csv`;
		a.click();
		URL.revokeObjectURL(url);
		toast.show('Export CSV téléchargé', 'success');
	}
</script>

<svelte:head>
	<title>Statistiques — Plinkk</title>
	<script src="https://cdn.jsdelivr.net/npm/chart.js"></script>
</svelte:head>

<div class="space-y-6">
	<PageHeader
		title="Statistiques"
		subtitle={plinkk ? `Performances de plinkk.fr/${plinkk.slug}` : 'Vue globale de vos performances'}
	>
		{#snippet actions()}
			{#if pages.length > 1}
				<FormSelect
					value={plinkk?.id || ''}
					ariaLabel="Sélectionner un Plinkk"
					onchange={(e) => {
						const val = (e.currentTarget as HTMLSelectElement).value;
						goto(val ? `/stats?plinkkId=${encodeURIComponent(val)}` : '/stats');
					}}
				>
					{#each pages as p (p.id)}
						<option value={p.id}>{p.name || p.slug} ({p.slug})</option>
					{/each}
				</FormSelect>
			{/if}
			<Button variant="secondary" icon="cloud_download" onclick={exportLinksCsv}>
				Exporter CSV
			</Button>
		{/snippet}
	</PageHeader>

	<!-- Tabs -->
	<Tabs
		tabs={[
			{ id: 'overview', label: 'Vue générale' },
			{ id: 'trends', label: 'Tendances' },
			{ id: 'links', label: 'Liens' },
			{ id: 'redirects', label: 'Redirections' },
			{ id: 'qrcodes', label: 'QR Codes' }
		]}
		active={activeTab}
		onchange={(id) => (activeTab = id as StatsTab)}
		label="Sections statistiques"
	/>

	{#if activeTab === 'overview'}
		<div class="space-y-6">
			<div class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
				<StatTile icon="visibility" variant="primary" value={fmt.format(data.totalViews)} label="Vues totales" />
				<StatTile icon="MousePointerClick" variant="success" value={fmt.format(data.totalClicks)} label="Clics totaux" />
				<StatTile icon="chartlineup" variant="neutral" value={fmt.format(avgPerLink)} label="Moyenne / lien" />
				<StatTile
					icon="Award"
					variant="warning"
					value={topLink ? topLink.title || topLink.url : '—'}
					label={topLink ? `Top lien (${fmt.format(topLink.clicks)} clics)` : 'Top lien'}
				/>
			</div>

			<SectionCard title="Vues des 30 derniers jours">
				{#snippet actions()}
					<span class="text-xs text-slate-400">Rétention : {data.maxStatsDays}j</span>
				{/snippet}
				<div class="h-72 sm:h-80">
					<canvas bind:this={overviewCanvas}></canvas>
				</div>
			</SectionCard>
		</div>

	{:else if activeTab === 'trends'}
		<div class="space-y-6">
			<SectionCard>
				<div class="flex flex-wrap items-end gap-4">
					<div>
						<label for="tr-from" class="block text-xs text-slate-400 mb-1">Du</label>
						<FormInput id="tr-from" type="date" bind:value={trendsFrom} />
					</div>
					<div>
						<label for="tr-to" class="block text-xs text-slate-400 mb-1">Au</label>
						<FormInput id="tr-to" type="date" bind:value={trendsTo} />
					</div>
					<div>
						<label for="tr-gran" class="block text-xs text-slate-400 mb-1">Granularité</label>
						<FormSelect id="tr-gran" bind:value={trendsGranularity}>
							<option value="day">Jour</option>
							<option value="hour">Heure</option>
						</FormSelect>
					</div>
					<Button
						variant="primary"
						loading={loadingTrends}
						disabled={loadingTrends}
						onclick={loadTrends}
					>
						{loadingTrends ? 'Chargement...' : 'Actualiser'}
					</Button>
				</div>
			</SectionCard>

			<div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
				<SectionCard title="Vues">
					<div class="h-72"><canvas bind:this={trendsViewsCanvas}></canvas></div>
				</SectionCard>
				<SectionCard title="Clics">
					<div class="h-72"><canvas bind:this={trendsClicksCanvas}></canvas></div>
				</SectionCard>
			</div>
		</div>

	{:else if activeTab === 'links'}
		<div class="space-y-6">
			<SectionCard>
				<div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
					<div>
						<label for="lk-search" class="block text-xs text-slate-400 mb-1">Rechercher</label>
						<FormInput id="lk-search" type="text" bind:value={linkSearch} placeholder="Titre ou URL..." icon="search" />
					</div>
					<div>
						<label for="lk-min" class="block text-xs text-slate-400 mb-1">Clics minimum</label>
						<FormInput id="lk-min" type="number" bind:value={linkMinClicks} />
					</div>
					<div>
						<label for="lk-top" class="block text-xs text-slate-400 mb-1">Afficher top</label>
						<FormInput id="lk-top" type="number" bind:value={linkTopN} />
					</div>
				</div>
			</SectionCard>

			<SectionCard title="Performance des liens">
				<div class="h-72"><canvas bind:this={linksCanvas}></canvas></div>
			</SectionCard>

			<SectionCard flush>
				<div class="overflow-x-auto">
					<table class="w-full text-left border-collapse">
						<thead>
							<tr class="border-b border-slate-800 text-xs uppercase text-slate-500 bg-slate-950/50">
								<th class="p-4 font-medium">Lien</th>
								<th class="p-4 font-medium">URL</th>
								<th class="p-4 font-medium text-right">Clics</th>
							</tr>
						</thead>
						<tbody class="divide-y divide-slate-800">
							{#if filteredLinks.length === 0}
								<tr><td colspan="3" class="p-8 text-center text-slate-500">Aucun lien correspondant.</td></tr>
							{:else}
								{#each filteredLinks as link (link.id)}
									<tr class="hover:bg-slate-800/30">
										<td class="p-4 text-sm font-medium text-white max-w-[200px] truncate">{link.title || 'Sans titre'}</td>
										<td class="p-4 text-xs text-slate-400 max-w-xs truncate">{link.url}</td>
										<td class="p-4 text-sm font-bold text-violet-400 text-right whitespace-nowrap">{fmt.format(link.clicks || 0)}</td>
									</tr>
								{/each}
							{/if}
						</tbody>
					</table>
				</div>
			</SectionCard>
		</div>

	{:else if activeTab === 'redirects'}
		<div class="space-y-6">
			<div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
				<StatTile icon="MousePointerClick" variant="primary" value={fmt.format(data.totalRedirectClicks)} label="Clics sur redirections" />
				<StatTile icon="Link" variant="neutral" value={redirects.length} label="Nombre de redirections" />
			</div>

			<SectionCard title="Clics des 30 derniers jours">
				<div class="h-72"><canvas bind:this={redirectsCanvas}></canvas></div>
			</SectionCard>

			<SectionCard flush>
				<div class="overflow-x-auto">
					<table class="w-full text-left border-collapse">
						<thead>
							<tr class="border-b border-slate-800 text-xs uppercase text-slate-500 bg-slate-950/50">
								<th class="p-4 font-medium">Slug</th>
								<th class="p-4 font-medium">Cible</th>
								<th class="p-4 font-medium text-right">Clics</th>
							</tr>
						</thead>
						<tbody class="divide-y divide-slate-800">
							{#if redirects.length === 0}
								<tr><td colspan="3" class="p-8 text-center text-slate-500">Aucune redirection trouvée.</td></tr>
							{:else}
								{#each redirects as r (r.id)}
									<tr class="hover:bg-slate-800/30">
										<td class="p-4 text-sm font-medium text-white whitespace-nowrap">{r.slug}</td>
										<td class="p-4 text-xs text-slate-400 max-w-xs truncate">{r.targetUrl}</td>
										<td class="p-4 text-sm font-bold text-cyan-400 text-right whitespace-nowrap">{fmt.format(r.clicks || 0)}</td>
									</tr>
								{/each}
							{/if}
						</tbody>
					</table>
				</div>
			</SectionCard>
		</div>

	{:else if activeTab === 'qrcodes'}
		<div class="space-y-6">
			<div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
				<StatTile icon="ScanLine" variant="primary" value={fmt.format(data.totalQrScans)} label="Scans totaux" />
				<StatTile icon="QrCode" variant="neutral" value={qrCodes.length} label="QR Codes" />
				<StatTile
					icon="chartlineup"
					variant="success"
					value={qrCodes.length ? fmt.format(Math.round(data.totalQrScans / qrCodes.length)) : 0}
					label="Moyenne / QR"
				/>
			</div>

			<SectionCard title="Scans des 30 derniers jours">
				<div class="h-72"><canvas bind:this={qrCanvas}></canvas></div>
			</SectionCard>

			<SectionCard flush>
				<div class="overflow-x-auto">
					<table class="w-full text-left border-collapse">
						<thead>
							<tr class="border-b border-slate-800 text-xs uppercase text-slate-500 bg-slate-950/50">
								<th class="p-4 font-medium">Nom</th>
								<th class="p-4 font-medium">Cible</th>
								<th class="p-4 font-medium">Statut</th>
								<th class="p-4 font-medium text-right">Scans</th>
							</tr>
						</thead>
						<tbody class="divide-y divide-slate-800">
							{#if qrCodes.length === 0}
								<tr><td colspan="4" class="p-8 text-center text-slate-500">Aucun QR Code trouvé.</td></tr>
							{:else}
								{#each qrCodes as qr (qr.id)}
									<tr class="hover:bg-slate-800/30">
										<td class="p-4 text-sm font-medium text-white max-w-[180px] truncate">{qr.name || 'Sans nom'}</td>
										<td class="p-4 text-xs text-slate-400 max-w-xs truncate">{qr.targetUrl}</td>
										<td class="p-4 text-xs whitespace-nowrap">
											<span class="px-2 py-0.5 rounded-full {qr.isActive ? 'bg-emerald-500/10 text-emerald-400' : 'bg-rose-500/10 text-rose-400'}">
												{qr.isActive ? 'Actif' : 'Inactif'}
											</span>
										</td>
										<td class="p-4 text-sm font-bold text-pink-400 text-right whitespace-nowrap">{fmt.format(qr.scansCount || 0)}</td>
									</tr>
								{/each}
							{/if}
						</tbody>
					</table>
				</div>
			</SectionCard>
		</div>
	{/if}
</div>

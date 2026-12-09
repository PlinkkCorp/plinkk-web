<script lang="ts">
	import { goto } from '$app/navigation';
	import { Button, FormInput, FormSelect, SectionCard, StatTile, Tabs } from '@kotbo/ui';
	import {
		AnalyticsChartCard,
		BarList,
		TimeSeriesChart,
		TrendChart,
		shortDate,
		type AnalyticsCardMetric,
		type AnalyticsViewOption,
		type BarListItem
	} from '@kotbo/ui/analytics';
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

	// Overview multi-series & AnalyticsChartCard state
	let overviewActiveMetric = $state('views');
	let overviewView = $state('lines');

	const overviewDates = $derived(
		data.viewsDaily30d.length > 0
			? data.viewsDaily30d.map((d) => d.date)
			: data.redirectReturns.map((d) => d.date)
	);
	const overviewLabels = $derived(overviewDates.map((d) => shortDate(d)));

	const overviewViewsValues = $derived(
		data.viewsDaily30d.length > 0
			? data.viewsDaily30d.map((d) => d.count)
			: overviewDates.map(() => 0)
	);
	const overviewRedirectsValues = $derived(data.redirectReturns.map((d) => d.count));
	const overviewQrValues = $derived(data.qrScansDaily30d.map((d) => d.count));

	const overviewMetrics = $derived<AnalyticsCardMetric[]>([
		{
			id: 'views',
			label: 'Vues (30j)',
			value: fmt.format(overviewViewsValues.reduce((sum, v) => sum + v, 0)),
			values: overviewViewsValues,
			spark: overviewViewsValues,
			color: '#8b5cf6',
			format: (v) => fmt.format(v)
		},
		{
			id: 'redirects',
			label: 'Redirections (30j)',
			value: fmt.format(overviewRedirectsValues.reduce((sum, v) => sum + v, 0)),
			values: overviewRedirectsValues,
			spark: overviewRedirectsValues,
			color: '#06b6d4',
			format: (v) => fmt.format(v)
		},
		{
			id: 'qrcodes',
			label: 'Scans QR (30j)',
			value: fmt.format(overviewQrValues.reduce((sum, v) => sum + v, 0)),
			values: overviewQrValues,
			spark: overviewQrValues,
			color: '#a855f7',
			format: (v) => fmt.format(v)
		}
	]);

	const overviewViewsOptions: AnalyticsViewOption[] = [
		{ id: 'lines', icon: 'chartlineup', label: 'Multi-séries' },
		{ id: 'line', icon: 'line-chart', label: 'Courbe' },
		{ id: 'bar', icon: 'bar-chart-2', label: 'Barres' },
		{ id: 'table', icon: 'table', label: 'Tableau' }
	];

	const overviewStacks = $derived([
		{ label: 'Vues', values: overviewViewsValues, color: '#8b5cf6' },
		{ label: 'Redirections', values: overviewRedirectsValues, color: '#06b6d4' },
		{ label: 'Scans QR', values: overviewQrValues, color: '#a855f7' }
	]);

	// Links BarList items
	const linkBarItems = $derived<BarListItem[]>(
		filteredLinks.map((l) => ({
			id: l.id,
			label: l.title || 'Sans titre',
			sub: l.url,
			value: l.clicks || 0,
			display: fmt.format(l.clicks || 0)
		}))
	);

	// Redirects & QR labels
	const redirectLabels = $derived(data.redirectReturns.map((d) => shortDate(d.date)));
	const redirectValues = $derived(data.redirectReturns.map((d) => d.count));
	const qrLabels = $derived(data.qrScansDaily30d.map((d) => shortDate(d.date)));
	const qrValues = $derived(data.qrScansDaily30d.map((d) => d.count));

	// Trends loader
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
</svelte:head>

<div class="space-y-6 min-w-0">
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

			<div class="min-w-0">
				<AnalyticsChartCard
					metrics={overviewMetrics}
					bind:active={overviewActiveMetric}
					labels={overviewLabels}
					views={overviewViewsOptions}
					bind:view={overviewView}
					height={300}
				>
					{#snippet toolbarExtra()}
						<span class="text-xs text-[#71717A] tabular-nums">Rétention : {data.maxStatsDays}j</span>
					{/snippet}
					{#snippet customPlot(currentView)}
						{#if currentView === 'lines'}
							<TimeSeriesChart
								labels={overviewLabels}
								mode="lines"
								stacks={overviewStacks}
								format={(v) => fmt.format(v)}
								height={300}
							/>
						{/if}
					{/snippet}
				</AnalyticsChartCard>
			</div>
		</div>

	{:else if activeTab === 'trends'}
		<div class="space-y-6">
			<SectionCard>
				<div class="flex flex-wrap items-end gap-4">
					<div class="w-full sm:w-auto">
						<label for="tr-from" class="block text-xs text-[#52525B] dark:text-[#A1A1AA] mb-1">Du</label>
						<FormInput id="tr-from" type="date" bind:value={trendsFrom} />
					</div>
					<div class="w-full sm:w-auto">
						<label for="tr-to" class="block text-xs text-[#52525B] dark:text-[#A1A1AA] mb-1">Au</label>
						<FormInput id="tr-to" type="date" bind:value={trendsTo} />
					</div>
					<div class="w-full sm:w-auto">
						<label for="tr-gran" class="block text-xs text-[#52525B] dark:text-[#A1A1AA] mb-1">Granularité</label>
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
				<div class="min-w-0">
					<SectionCard title="Vues">
						{#if trendsGranularity === 'day'}
							<TrendChart
								dates={trendsViews.map((d) => d.date)}
								values={trendsViews.map((d) => d.count)}
								label="Vues"
								previousLabel="Période précédente"
								color="#8b5cf6"
								height={280}
								format={(v) => fmt.format(v)}
							/>
						{:else}
							<TimeSeriesChart
								labels={trendsViews.map((d) => d.date)}
								mode="line"
								main={{ label: 'Vues', values: trendsViews.map((d) => d.count), color: '#8b5cf6' }}
								height={280}
								format={(v) => fmt.format(v)}
							/>
						{/if}
					</SectionCard>
				</div>
				<div class="min-w-0">
					<SectionCard title="Clics">
						{#if trendsGranularity === 'day'}
							<TrendChart
								dates={trendsClicks.map((d) => d.date)}
								values={trendsClicks.map((d) => d.count)}
								label="Clics"
								previousLabel="Période précédente"
								color="#06b6d4"
								height={280}
								format={(v) => fmt.format(v)}
							/>
						{:else}
							<TimeSeriesChart
								labels={trendsClicks.map((d) => d.date)}
								mode="line"
								main={{ label: 'Clics', values: trendsClicks.map((d) => d.count), color: '#06b6d4' }}
								height={280}
								format={(v) => fmt.format(v)}
							/>
						{/if}
					</SectionCard>
				</div>
			</div>
		</div>

	{:else if activeTab === 'links'}
		<div class="space-y-6">
			<SectionCard>
				<div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
					<div>
						<label for="lk-search" class="block text-xs text-[#52525B] dark:text-[#A1A1AA] mb-1">Rechercher</label>
						<FormInput id="lk-search" type="text" bind:value={linkSearch} placeholder="Titre ou URL..." icon="search" />
					</div>
					<div>
						<label for="lk-min" class="block text-xs text-[#52525B] dark:text-[#A1A1AA] mb-1">Clics minimum</label>
						<FormInput id="lk-min" type="number" bind:value={linkMinClicks} />
					</div>
					<div>
						<label for="lk-top" class="block text-xs text-[#52525B] dark:text-[#A1A1AA] mb-1">Afficher top</label>
						<FormInput id="lk-top" type="number" bind:value={linkTopN} />
					</div>
				</div>
			</SectionCard>

			<SectionCard title="Performance des liens">
				<BarList items={linkBarItems} color="#8b5cf6" empty="Aucun lien correspondant." />
			</SectionCard>

			<SectionCard flush>
				<div class="overflow-x-auto">
					<table class="w-full text-left border-collapse">
						<thead>
							<tr class="border-b border-[#E4E4E7] dark:border-[#27272D] text-xs font-medium text-[#71717A] bg-[#F7F7F8] dark:bg-[#111114]">
								<th class="p-4 font-semibold">Lien</th>
								<th class="p-4 font-semibold">URL</th>
								<th class="p-4 font-semibold text-right">Clics</th>
							</tr>
						</thead>
						<tbody class="divide-y divide-[#ECECEF] dark:divide-[#1F1F24]">
							{#if filteredLinks.length === 0}
								<tr><td colspan="3" class="p-8 text-center text-[#71717A]">Aucun lien correspondant.</td></tr>
							{:else}
								{#each filteredLinks as link (link.id)}
									<tr class="hover:bg-[#F7F7F8] dark:hover:bg-[#202026] transition-colors">
										<td class="p-4 text-sm font-medium text-[#111113] dark:text-[#FAFAFA] max-w-[200px] truncate">{link.title || 'Sans titre'}</td>
										<td class="p-4 text-xs text-[#52525B] dark:text-[#A1A1AA] max-w-xs truncate">{link.url}</td>
										<td class="p-4 text-sm font-semibold tabular-nums text-[#1D4ED8] dark:text-[#60A5FA] text-right whitespace-nowrap">{fmt.format(link.clicks || 0)}</td>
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

			<div class="min-w-0">
				<SectionCard title="Clics des 30 derniers jours">
					<TimeSeriesChart
						labels={redirectLabels}
						mode="line"
						main={{ label: 'Clics redirections', values: redirectValues, color: '#06b6d4' }}
						height={280}
						format={(v) => fmt.format(v)}
					/>
				</SectionCard>
			</div>

			<SectionCard flush>
				<div class="overflow-x-auto">
					<table class="w-full text-left border-collapse">
						<thead>
							<tr class="border-b border-[#E4E4E7] dark:border-[#27272D] text-xs font-medium text-[#71717A] bg-[#F7F7F8] dark:bg-[#111114]">
								<th class="p-4 font-semibold">Slug</th>
								<th class="p-4 font-semibold">Cible</th>
								<th class="p-4 font-semibold text-right">Clics</th>
							</tr>
						</thead>
						<tbody class="divide-y divide-[#ECECEF] dark:divide-[#1F1F24]">
							{#if redirects.length === 0}
								<tr><td colspan="3" class="p-8 text-center text-[#71717A]">Aucune redirection trouvée.</td></tr>
							{:else}
								{#each redirects as r (r.id)}
									<tr class="hover:bg-[#F7F7F8] dark:hover:bg-[#202026] transition-colors">
										<td class="p-4 text-sm font-medium text-[#111113] dark:text-[#FAFAFA] whitespace-nowrap">{r.slug}</td>
										<td class="p-4 text-xs text-[#52525B] dark:text-[#A1A1AA] max-w-xs truncate">{r.targetUrl}</td>
										<td class="p-4 text-sm font-semibold tabular-nums text-[#15803D] dark:text-[#4ADE80] text-right whitespace-nowrap">{fmt.format(r.clicks || 0)}</td>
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

			<div class="min-w-0">
				<SectionCard title="Scans des 30 derniers jours">
					<TimeSeriesChart
						labels={qrLabels}
						mode="line"
						main={{ label: 'Scans QR', values: qrValues, color: '#a855f7' }}
						height={280}
						format={(v) => fmt.format(v)}
					/>
				</SectionCard>
			</div>

			<SectionCard flush>
				<div class="overflow-x-auto">
					<table class="w-full text-left border-collapse">
						<thead>
							<tr class="border-b border-[#E4E4E7] dark:border-[#27272D] text-xs font-medium text-[#71717A] bg-[#F7F7F8] dark:bg-[#111114]">
								<th class="p-4 font-semibold">Nom</th>
								<th class="p-4 font-semibold">Cible</th>
								<th class="p-4 font-semibold">Statut</th>
								<th class="p-4 font-semibold text-right">Scans</th>
							</tr>
						</thead>
						<tbody class="divide-y divide-[#ECECEF] dark:divide-[#1F1F24]">
							{#if qrCodes.length === 0}
								<tr><td colspan="4" class="p-8 text-center text-[#71717A]">Aucun QR Code trouvé.</td></tr>
							{:else}
								{#each qrCodes as qr (qr.id)}
									<tr class="hover:bg-[#F7F7F8] dark:hover:bg-[#202026] transition-colors">
										<td class="p-4 text-sm font-medium text-[#111113] dark:text-[#FAFAFA] max-w-[180px] truncate">{qr.name || 'Sans nom'}</td>
										<td class="p-4 text-xs text-[#52525B] dark:text-[#A1A1AA] max-w-xs truncate">{qr.targetUrl}</td>
										<td class="p-4 text-xs whitespace-nowrap">
											<span class="px-2 py-0.5 rounded-md border {qr.isActive ? 'bg-[#F0FDF4] dark:bg-[#22C55E]/[0.12] text-[#15803D] dark:text-[#4ADE80] border-[#BBF7D0] dark:border-[#22C55E]/[0.28]' : 'bg-[#FEF2F2] dark:bg-[#EF4444]/[0.12] text-[#B91C1C] dark:text-[#F87171] border-[#FECACA] dark:border-[#EF4444]/[0.28]'}">
												{qr.isActive ? 'Actif' : 'Inactif'}
											</span>
										</td>
										<td class="p-4 text-sm font-semibold tabular-nums text-[#B45309] dark:text-[#FBBF24] text-right whitespace-nowrap">{fmt.format(qr.scansCount || 0)}</td>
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

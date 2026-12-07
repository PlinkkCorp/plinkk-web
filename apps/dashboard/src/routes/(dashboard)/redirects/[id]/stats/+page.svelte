<script lang="ts">
	import { Button, SectionCard, StatTile } from '@kotbo/ui';
	import { TimeSeriesChart, fmtNumber } from '@kotbo/ui/analytics';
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

	const avgClicksPerDay = $derived(
		Math.round(data.chartData.reduce((a, b) => a + b.count, 0) / 30)
	);
	const shortUrl = $derived(`${data.frontendUrl}/r/${data.redirect.slug}`);
	const isExpired = $derived(
		Boolean(data.redirect.expiresAt && new Date(data.redirect.expiresAt).getTime() < Date.now())
	);
	const chartLabels = $derived(
		data.chartData.map((d) =>
			new Date(d.date).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })
		)
	);
	const chartValues = $derived(data.chartData.map((d) => d.count));

	function copyShortUrl() {
		navigator.clipboard?.writeText(shortUrl);
		toast.show('Lien court copié !', 'success');
	}
</script>

<svelte:head>
	<title>Statistiques - {data.redirect.slug} — Plinkk</title>
</svelte:head>

<div class="space-y-8 min-w-0">
	<PageHeader
		title="Statistiques /r/{data.redirect.slug}"
		subtitle={data.redirect.title || 'Analyse détaillée du trafic de votre lien court.'}
	>
		{#snippet actions()}
			<Button href="/redirects" variant="secondary" icon="arrow_back">
				Retour aux redirections
			</Button>
		{/snippet}
	</PageHeader>

	<div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
		<StatTile icon="MousePointerClick" variant="primary" value={data.redirect.clicks} label="Clics totaux" />
		<StatTile icon="chartlineup" variant="success" value={avgClicksPerDay} label="Clics/jour (moy.)" />
		<StatTile
			icon="Calendar"
			variant="warning"
			value={new Date(data.redirect.createdAt).toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit' })}
			label="Créé le"
		/>
		<StatTile
			icon={data.redirect.isActive ? 'check_circle' : 'alert-triangle'}
			variant={data.redirect.isActive ? 'success' : 'danger'}
			value={data.redirect.isActive ? 'Actif' : 'Inactif'}
			label="Statut"
		/>
	</div>

	<SectionCard title="Clics des 30 derniers jours">
		{#if data.chartData.length === 0}
			<div class="py-12 text-center text-sm text-slate-400">Aucune donnée sur cette période.</div>
		{:else}
			<div class="w-full min-w-0">
				<TimeSeriesChart
					labels={chartLabels}
					mode="line"
					main={{
						label: 'Clics',
						values: chartValues,
						color: '#8b5cf6'
					}}
					height={320}
					format={(v) => fmtNumber(v, 'fr-FR')}
				/>
			</div>
		{/if}
	</SectionCard>

	<SectionCard title="Informations & Cible">
		<div class="space-y-6">
			<div class="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
				<span class="text-slate-500 font-medium md:col-span-3 lg:col-span-2 uppercase tracking-widest text-[10px]">
					Lien court
				</span>
				<div class="md:col-span-9 lg:col-span-10 flex flex-wrap sm:flex-nowrap items-center gap-3 min-w-0">
					<div class="flex-1 min-w-0 bg-slate-950 border border-slate-800 px-4 py-3 rounded-xl font-mono text-sm text-violet-300 truncate">
						{shortUrl}
					</div>
					<Button variant="secondary" onclick={copyShortUrl}>
						Copier
					</Button>
				</div>
			</div>

			<div class="grid grid-cols-1 md:grid-cols-12 gap-3 items-center border-t border-slate-800/60 pt-5">
				<span class="text-slate-500 font-medium md:col-span-3 lg:col-span-2 uppercase tracking-widest text-[10px]">
					URL cible
				</span>
				<div class="md:col-span-9 lg:col-span-10 min-w-0">
					<a
						href={safeHref(data.redirect.targetUrl)}
						target="_blank"
						rel="noopener noreferrer"
						class="block bg-slate-950 border border-slate-800 px-4 py-3 rounded-xl text-sm text-slate-300 hover:text-white hover:border-violet-500/50 break-all transition-colors"
					>
						{data.redirect.targetUrl}
					</a>
				</div>
			</div>

			{#if data.redirect.expiresAt}
				<div class="grid grid-cols-1 md:grid-cols-12 gap-3 items-center border-t border-slate-800/60 pt-5">
					<span class="text-slate-500 font-medium md:col-span-3 lg:col-span-2 uppercase tracking-widest text-[10px]">
						Expiration
					</span>
					<div class="md:col-span-9 lg:col-span-10 flex flex-wrap items-center gap-3">
						<span class="px-4 py-2 bg-slate-950 border border-slate-800 rounded-xl text-sm {isExpired ? 'text-rose-400' : 'text-slate-300'}">
							{new Date(data.redirect.expiresAt).toLocaleDateString('fr-FR', {
								day: 'numeric',
								month: 'long',
								year: 'numeric'
							})}
						</span>
						{#if isExpired}
							<span class="px-3 py-1 bg-rose-500/10 text-rose-400 text-[10px] font-bold uppercase rounded-lg border border-rose-500/20">
								Lien Expiré
							</span>
						{/if}
					</div>
				</div>
			{/if}
		</div>
	</SectionCard>
</div>

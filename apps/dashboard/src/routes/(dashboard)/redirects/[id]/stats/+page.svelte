<script lang="ts">
	import { onMount } from 'svelte';
	import PageHeader from '$lib/components/PageHeader.svelte';
	import StatCard from '$lib/components/StatCard.svelte';
	import { toast } from '$lib/stores/toast.svelte';

	let { data } = $props();

	let chartCanvas = $state<HTMLCanvasElement | null>(null);

	const avgClicksPerDay = $derived(
		Math.round(data.chartData.reduce((a, b) => a + b.count, 0) / 30)
	);
	const shortUrl = $derived(`${data.frontendUrl}/r/${data.redirect.slug}`);
	const isExpired = $derived(
		Boolean(data.redirect.expiresAt && new Date(data.redirect.expiresAt).getTime() < Date.now())
	);

	onMount(() => {
		let chart: any = null;
		function init() {
			const ChartCtor = typeof window !== 'undefined' ? (window as any).Chart : null;
			if (!ChartCtor || !chartCanvas) return false;
			const ctx = chartCanvas.getContext('2d');
			if (!ctx) return false;

			chart = new ChartCtor(ctx, {
				type: 'line',
				data: {
					labels: data.chartData.map((d) =>
						new Date(d.date).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })
					),
					datasets: [
						{
							label: 'Clics',
							data: data.chartData.map((d) => d.count),
							borderColor: 'rgb(139, 92, 246)',
							backgroundColor: 'rgba(139, 92, 246, 0.1)',
							fill: true,
							tension: 0.4,
							pointRadius: 4,
							pointHoverRadius: 7,
							borderWidth: 2.5
						}
					]
				},
				options: {
					responsive: true,
					maintainAspectRatio: false,
					plugins: { legend: { display: false } },
					scales: {
						x: {
							grid: { display: false },
							ticks: { color: '#64748b', maxTicksLimit: 10, font: { size: 10 } }
						},
						y: {
							beginAtZero: true,
							grid: { color: 'rgba(255, 255, 255, 0.05)' },
							ticks: { color: '#64748b', precision: 0, font: { size: 10 } }
						}
					}
				}
			});
			return true;
		}

		if (!init()) {
			const t = setInterval(() => {
				if (init()) clearInterval(t);
			}, 100);
			return () => {
				clearInterval(t);
				if (chart) chart.destroy();
			};
		}

		return () => {
			if (chart) chart.destroy();
		};
	});

	function copyShortUrl() {
		navigator.clipboard?.writeText(shortUrl);
		toast.show('Lien court copié !', 'success');
	}
</script>

<svelte:head>
	<title>Statistiques - {data.redirect.slug} — Plinkk</title>
	<script src="https://cdn.jsdelivr.net/npm/chart.js"></script>
</svelte:head>

<div class="space-y-8">
	<PageHeader
		title="Statistiques /r/{data.redirect.slug}"
		subtitle={data.redirect.title || 'Analyse détaillée du trafic de votre lien court.'}
	>
		{#snippet actions()}
			<a
				href="/redirects"
				class="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-sm font-medium border border-slate-700 transition-colors"
			>
				← Retour aux redirections
			</a>
		{/snippet}
	</PageHeader>

	<div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
		<StatCard label="Clics totaux" value={data.redirect.clicks} iconBg="bg-violet-500/10" iconColor="text-violet-400" />
		<StatCard label="Clics/jour (moy.)" value={avgClicksPerDay} iconBg="bg-emerald-500/10" iconColor="text-emerald-400" />
		<StatCard
			label="Créé le"
			value={new Date(data.redirect.createdAt).toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit' })}
			iconBg="bg-amber-500/10"
			iconColor="text-amber-400"
		/>
		<StatCard
			label="Statut"
			value={data.redirect.isActive ? 'Actif' : 'Inactif'}
			iconBg={data.redirect.isActive ? 'bg-emerald-500/10' : 'bg-rose-500/10'}
			iconColor={data.redirect.isActive ? 'text-emerald-400' : 'text-rose-400'}
		/>
	</div>

	<div class="bg-slate-900/50 border border-slate-800 rounded-3xl p-6 md:p-8">
		<h2 class="font-bold text-white text-xl mb-6">Clics des 30 derniers jours</h2>
		<div class="h-80 w-full">
			<canvas bind:this={chartCanvas}></canvas>
		</div>
	</div>

	<div class="bg-slate-900/50 border border-slate-800 rounded-3xl p-6 md:p-8 space-y-6">
		<h2 class="font-bold text-white text-xl">Informations & Cible</h2>

		<div class="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
			<span class="text-slate-500 font-medium md:col-span-3 lg:col-span-2 uppercase tracking-widest text-[10px]">
				Lien court
			</span>
			<div class="md:col-span-9 lg:col-span-10 flex items-center gap-3 min-w-0">
				<div class="flex-1 min-w-0 bg-slate-950 border border-slate-800 px-4 py-3 rounded-xl font-mono text-sm text-violet-300 truncate">
					{shortUrl}
				</div>
				<button
					type="button"
					onclick={copyShortUrl}
					class="px-4 py-3 bg-slate-800 text-slate-300 hover:text-white hover:bg-slate-700 rounded-xl border border-slate-700 text-sm font-medium shrink-0"
				>
					Copier
				</button>
			</div>
		</div>

		<div class="grid grid-cols-1 md:grid-cols-12 gap-3 items-center border-t border-slate-800/60 pt-5">
			<span class="text-slate-500 font-medium md:col-span-3 lg:col-span-2 uppercase tracking-widest text-[10px]">
				URL cible
			</span>
			<div class="md:col-span-9 lg:col-span-10 min-w-0">
				<a
					href={data.redirect.targetUrl}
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
				<div class="md:col-span-9 lg:col-span-10 flex items-center gap-3">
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
</div>

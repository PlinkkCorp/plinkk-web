<script lang="ts">
	import { onMount } from 'svelte';
	import { replaceState } from '$app/navigation';
	import PageHeader from '$lib/components/PageHeader.svelte';

	let { data } = $props();

	let paymentBanner = $state<'success' | 'cancel' | null>(data.paymentStatus);

	onMount(() => {
		if (paymentBanner) {
			replaceState('/premium', {});
		}
		try {
			if (!sessionStorage.getItem('plinkk_t_premium_view')) {
				sessionStorage.setItem('plinkk_t_premium_view', '1');
				navigator.sendBeacon(
					'/api/track',
					new Blob([JSON.stringify({ event: 'premium_view' })], { type: 'application/json' })
				);
			}
		} catch {
			// ignore tracking errors
		}
	});

	const plans = [
		{
			name: 'Gratuit',
			price: '0 €',
			period: 'toujours',
			badge: null,
			highlight: false,
			features: ['1 page Plinkk', 'Liens illimités', 'Thèmes de base', 'Stats 7 jours', '1 redirection']
		},
		{
			name: 'Mensuel',
			price: '4,99 €',
			period: 'mois',
			badge: 'Populaire',
			highlight: true,
			features: [
				'5 pages Plinkk',
				'10 redirections',
				'Tous les thèmes',
				'Stats 365 jours',
				'Stats avancées et précision fine',
				'Extensions modulables',
				'Badge Premium'
			]
		},
		{
			name: 'Annuel',
			price: '49,90 €',
			period: 'an',
			badge: '-17 %',
			note: 'Environ 4,16 €/mois — 2 mois offerts',
			highlight: false,
			features: ['Tout le plan Mensuel', 'Extensions incluses', 'Support prioritaire']
		},
		{
			name: 'Lifetime',
			price: '75 €',
			period: 'une fois',
			badge: 'À vie',
			note: 'Paiement unique, accès à vie',
			highlight: false,
			features: ['Tout inclus, pour toujours', 'Futures fonctionnalités', 'Aucun renouvellement']
		}
	];

	const comparison = [
		{ feature: 'Pages Plinkk', free: '1', premium: '5' },
		{ feature: 'Redirections', free: '1', premium: '10' },
		{ feature: 'QR codes personnalisés', free: '10', premium: '20' },
		{ feature: 'Statistiques en temps réel', free: '7 jours', premium: '365 jours' },
		{ feature: 'Tendances détaillées et exports', free: 'Non', premium: 'Oui' },
		{ feature: 'Cosmétiques : bannières GIF / image', free: 'Non', premium: 'Oui' },
		{ feature: 'Plinkk protégé par mot de passe', free: 'Non', premium: 'Oui' },
		{ feature: 'Support prioritaire', free: 'Non', premium: 'Oui' }
	];
</script>

<svelte:head>
	<title>Premium — Plinkk</title>
</svelte:head>

<div class="space-y-8">
	<PageHeader
		title="Plinkk Premium"
		subtitle="Passez à la vitesse supérieure : fonctionnalités avancées, thèmes exclusifs et support prioritaire."
	>
		{#snippet actions()}
			<a
				href="/premium/configure"
				class="px-5 py-2.5 rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white text-sm font-semibold shadow-lg shadow-violet-900/20 hover:shadow-violet-900/40 transition-all"
			>
				Configurer mon offre →
			</a>
		{/snippet}
	</PageHeader>

	{#if paymentBanner === 'success'}
		<div class="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-sm font-medium">
			✅ Paiement réussi ! Vos limites ont été mises à jour.
		</div>
	{:else if paymentBanner === 'cancel'}
		<div class="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-300 text-sm font-medium">
			⚠️ Paiement annulé. Vous pouvez réessayer à tout moment.
		</div>
	{/if}

	<!-- Plans Grid -->
	<div class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6">
		{#each plans as plan (plan.name)}
			<div
				class="rounded-3xl p-6 flex flex-col justify-between border transition-all {plan.highlight
					? 'bg-gradient-to-b from-violet-950/60 to-slate-900 border-violet-500/50 shadow-xl shadow-violet-950/30'
					: 'bg-slate-900/70 border-slate-800'}"
			>
				<div>
					<div class="flex items-center justify-between gap-2 mb-4">
						<h2 class="text-lg font-bold text-white">{plan.name}</h2>
						{#if plan.badge}
							<span class="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase bg-violet-500/20 text-violet-300 border border-violet-500/30">
								{plan.badge}
							</span>
						{/if}
					</div>

					<div class="mb-4">
						<span class="text-3xl font-extrabold text-white">{plan.price}</span>
						<span class="text-xs text-slate-400"> / {plan.period}</span>
						{#if plan.note}
							<p class="text-xs text-slate-400 mt-1">{plan.note}</p>
						{/if}
					</div>

					<ul class="space-y-2.5 text-sm text-slate-300 mb-6">
						{#each plan.features as feat (feat)}
							<li class="flex items-start gap-2">
								<span class="text-emerald-400 mt-0.5">✓</span>
								<span>{feat}</span>
							</li>
						{/each}
					</ul>
				</div>

				<a
					href="/premium/configure"
					class="w-full py-2.5 rounded-xl text-center text-sm font-semibold transition-colors {plan.highlight
						? 'bg-violet-600 hover:bg-violet-500 text-white'
						: 'bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700'}"
				>
					Choisir {plan.name}
				</a>
			</div>
		{/each}
	</div>

	<!-- Comparison Table -->
	<div class="bg-slate-900/60 border border-slate-800 rounded-3xl overflow-hidden">
		<div class="p-6 border-b border-slate-800">
			<h2 class="text-lg font-bold text-white">Comparatif des offres</h2>
		</div>
		<div class="overflow-x-auto">
			<table class="w-full text-left border-collapse">
				<thead>
					<tr class="border-b border-slate-800 text-xs uppercase text-slate-500 bg-slate-950/40">
						<th class="p-4 font-semibold">Fonctionnalité</th>
						<th class="p-4 font-semibold text-center">Gratuit</th>
						<th class="p-4 font-semibold text-center text-violet-300">Premium</th>
					</tr>
				</thead>
				<tbody class="divide-y divide-slate-800/60 text-sm">
					{#each comparison as row (row.feature)}
						<tr class="hover:bg-slate-800/20">
							<td class="p-4 text-slate-200">{row.feature}</td>
							<td class="p-4 text-center text-slate-400">{row.free}</td>
							<td class="p-4 text-center text-violet-300 font-semibold">{row.premium}</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
	</div>
</div>

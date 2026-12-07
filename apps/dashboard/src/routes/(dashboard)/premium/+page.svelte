<script lang="ts">
	import { onMount } from 'svelte';
	import { replaceState } from '$app/navigation';
	import { Button, Callout, SectionCard } from '@kotbo/ui';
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
			note: 'Environ 4,16 €/mois, soit 2 mois offerts',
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

<div class="space-y-8 min-w-0">
	<PageHeader
		title="Plinkk Premium"
		subtitle="Fonctionnalités avancées, thèmes exclusifs et support prioritaire."
	>
		{#snippet actions()}
			<Button href="/premium/configure" variant="primary" iconRight="arrow_forward">
				Configurer mon offre
			</Button>
		{/snippet}
	</PageHeader>

	{#if paymentBanner === 'success'}
		<Callout variant="success" title="Paiement confirmé">
			Vos limites ont été mises à jour.
		</Callout>
	{:else if paymentBanner === 'cancel'}
		<Callout variant="warning" title="Paiement annulé">
			Vous pouvez réessayer à tout moment.
		</Callout>
	{/if}

	<!-- Plans Grid -->
	<div class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6">
		{#each plans as plan (plan.name)}
			<div
				class="rounded-lg p-6 flex flex-col justify-between border transition-colors min-w-0 {plan.highlight
					? 'bg-[#FFFFFF] dark:bg-[#16161A] border-[#2563EB] dark:border-[#3B82F6] shadow-[0_2px_8px_rgba(37,99,235,0.08)] ring-1 ring-[#2563EB]/15 dark:ring-[#3B82F6]/20'
					: 'bg-[#FFFFFF] dark:bg-[#16161A] border-[#E4E4E7] dark:border-[#27272D] shadow-[0_1px_2px_rgba(17,17,19,0.04)] hover:border-[#D4D4D8] dark:hover:border-[#3F3F46]'}"
			>
				<div>
					<div class="flex items-center justify-between gap-2 mb-4">
						<h2 class="text-lg font-semibold text-[#111113] dark:text-[#FAFAFA] tracking-[-0.015em]">{plan.name}</h2>
						{#if plan.badge}
							<span class="px-2 py-0.5 rounded-md text-[11px] font-medium {plan.highlight
								? 'bg-[#EFF6FF] dark:bg-[#3B82F6]/[0.14] text-[#1D4ED8] dark:text-[#60A5FA] border border-[#BFDBFE] dark:border-[#3B82F6]/30'
								: 'bg-[#FFFBEB] dark:bg-[#F59E0B]/[0.12] text-[#B45309] dark:text-[#FBBF24] border border-[#FDE68A] dark:border-[#F59E0B]/[0.28]'}">
								{plan.badge}
							</span>
						{/if}
					</div>

					<div class="mb-4">
						<span class="text-3xl font-bold text-[#111113] dark:text-[#FAFAFA] tabular-nums tracking-[-0.025em]">{plan.price}</span>
						<span class="text-xs text-[#71717A]"> / {plan.period}</span>
						{#if plan.note}
							<p class="text-xs text-[#52525B] dark:text-[#A1A1AA] mt-1">{plan.note}</p>
						{/if}
					</div>

					<ul class="space-y-2.5 text-sm text-[#52525B] dark:text-[#A1A1AA] mb-6">
						{#each plan.features as feat (feat)}
							<li class="flex items-start gap-2">
								<span class="text-[#15803D] dark:text-[#4ADE80] mt-0.5 shrink-0 font-semibold">✓</span>
								<span>{feat}</span>
							</li>
						{/each}
					</ul>
				</div>

				<Button href="/premium/configure" variant={plan.highlight ? 'primary' : 'secondary'} fullWidth>
					Choisir {plan.name}
				</Button>
			</div>
		{/each}
	</div>

	<!-- Comparison Table -->
	<SectionCard title="Comparatif des offres" flush>
		<div class="overflow-x-auto">
			<table class="w-full text-left border-collapse">
				<thead>
					<tr class="border-b border-[#E4E4E7] dark:border-[#27272D] text-xs font-medium text-[#71717A] bg-[#F7F7F8] dark:bg-[#111114]">
						<th class="p-4 font-semibold">Fonctionnalité</th>
						<th class="p-4 font-semibold text-center">Gratuit</th>
						<th class="p-4 font-semibold text-center text-[#1D4ED8] dark:text-[#60A5FA]">Premium</th>
					</tr>
				</thead>
				<tbody class="divide-y divide-[#ECECEF] dark:divide-[#1F1F24] text-sm">
					{#each comparison as row (row.feature)}
						<tr class="hover:bg-[#F7F7F8] dark:hover:bg-[#202026] transition-colors">
							<td class="p-4 text-[#111113] dark:text-[#FAFAFA]">{row.feature}</td>
							<td class="p-4 text-center text-[#52525B] dark:text-[#A1A1AA] tabular-nums">{row.free}</td>
							<td class="p-4 text-center text-[#1D4ED8] dark:text-[#60A5FA] font-semibold tabular-nums">{row.premium}</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
	</SectionCard>
</div>

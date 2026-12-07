<script lang="ts">
	import { onMount } from 'svelte';
	import { invalidateAll } from '$app/navigation';
	import { Button, ConfirmModal, SectionCard } from '@kotbo/ui';
	import PageHeader from '$lib/components/PageHeader.svelte';
	import { toast } from '$lib/stores/toast.svelte';

	let { data } = $props();

	let selectedPlan = $state<'free' | 'monthly' | 'yearly' | 'lifetime'>(
		data.subscription.isPremium ? 'monthly' : 'monthly'
	);
	let extraPlinkks = $state(data.subscription.extraPlinkks);
	let extraRedirects = $state(data.subscription.extraRedirects);
	let extraQrCodes = $state(data.subscription.extraQrCodes);
	let submitting = $state(false);
	let cancelModalOpen = $state(false);
	let cancelling = $state(false);

	onMount(() => {
		try {
			if (!sessionStorage.getItem('plinkk_t_config_view')) {
				sessionStorage.setItem('plinkk_t_config_view', '1');
				navigator.sendBeacon(
					'/api/track',
					new Blob([JSON.stringify({ event: 'config_view' })], { type: 'application/json' })
				);
			}
		} catch {
			// ignore tracking errors
		}
	});

	const basePrice = $derived(
		selectedPlan === 'monthly'
			? 4.99
			: selectedPlan === 'yearly'
				? 49.9
				: selectedPlan === 'lifetime'
					? 75
					: 0
	);
	const extensionsMonthly = $derived(
		extraPlinkks * 1.99 + extraRedirects * 0.99 + extraQrCodes * 0.99
	);
	const totalDisplay = $derived((basePrice + extensionsMonthly).toFixed(2).replace('.', ','));

	async function handleApply() {
		if (submitting) return;
		submitting = true;
		try {
			const res = await fetch('/api/stripe/update-plan', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					premium: selectedPlan !== 'free',
					plan: selectedPlan === 'free' ? undefined : selectedPlan,
					extraPlinkks,
					extraRedirects,
					extraQrCodes
				})
			});
			const result = await res.json().catch(() => ({}));
			if (!res.ok) {
				throw new Error(result.error || 'Erreur lors de la mise à jour');
			}
			if (result.url) {
				window.location.href = result.url;
				return;
			}
			toast.show(result.message || 'Offre mise à jour !', 'success');
			await invalidateAll();
		} catch (err) {
			toast.show(err instanceof Error ? err.message : 'Erreur', 'error');
		} finally {
			submitting = false;
		}
	}

	async function handleCancelSubscription() {
		if (cancelling) return;
		cancelling = true;
		try {
			const res = await fetch('/api/stripe/cancel-subscription', { method: 'POST' });
			const result = await res.json().catch(() => ({}));
			if (!res.ok) throw new Error(result.error || 'Erreur lors de la résiliation');
			toast.show(result.message || 'Résiliation programmée', 'success');
			cancelModalOpen = false;
			await invalidateAll();
		} catch (err) {
			toast.show(err instanceof Error ? err.message : 'Erreur', 'error');
		} finally {
			cancelling = false;
		}
	}
</script>

<svelte:head>
	<title>Configurer mon offre — Plinkk</title>
</svelte:head>

<div class="space-y-8 min-w-0">
	<PageHeader
		title="Configurer mon offre"
		subtitle="Choisissez votre formule et ajoutez des extensions à la carte."
	>
		{#snippet actions()}
			<Button href="/premium" variant="secondary" icon="arrow_back">
				Retour aux offres
			</Button>
		{/snippet}
	</PageHeader>

	<div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
		<div class="lg:col-span-8 space-y-6 min-w-0">
			<!-- Plan selection -->
			<SectionCard title="1. Formule de base">
				<div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
					{#each [
						{ id: 'free', label: 'Gratuit', price: '0 €' },
						{ id: 'monthly', label: 'Premium Mensuel', price: '4,99 €/mois' },
						{ id: 'yearly', label: 'Premium Annuel', price: '49,90 €/an' },
						{ id: 'lifetime', label: 'Premium Lifetime', price: '75 € (à vie)' }
					] as opt (opt.id)}
						<button
							type="button"
							onclick={() => (selectedPlan = opt.id as typeof selectedPlan)}
							class="p-4 rounded-2xl border text-left transition-all {selectedPlan === opt.id
								? 'bg-violet-500/15 border-violet-500 ring-1 ring-violet-500'
								: 'bg-slate-950/50 border-slate-800 hover:border-slate-700'}"
						>
							<div class="font-semibold text-white text-sm">{opt.label}</div>
							<div class="text-xs text-slate-400 mt-1">{opt.price}</div>
						</button>
					{/each}
				</div>
			</SectionCard>

			<!-- Extensions -->
			<SectionCard title="2. Extensions modulables">
				<div class="space-y-4">
					<div class="flex flex-wrap sm:flex-nowrap items-center justify-between gap-4 p-4 rounded-2xl bg-slate-950/50 border border-slate-800">
						<div class="min-w-0">
							<p class="font-semibold text-white text-sm">Pages Plinkk supplémentaires</p>
							<p class="text-xs text-slate-400">+1,99 €/mois par unité</p>
						</div>
						<div class="flex items-center gap-3 shrink-0">
							<Button
								variant="secondary"
								size="sm"
								onclick={() => (extraPlinkks = Math.max(0, extraPlinkks - 1))}
							>
								-
							</Button>
							<span class="w-6 text-center font-bold text-white">{extraPlinkks}</span>
							<Button
								variant="secondary"
								size="sm"
								onclick={() => (extraPlinkks += 1)}
							>
								+
							</Button>
						</div>
					</div>

					<div class="flex flex-wrap sm:flex-nowrap items-center justify-between gap-4 p-4 rounded-2xl bg-slate-950/50 border border-slate-800">
						<div class="min-w-0">
							<p class="font-semibold text-white text-sm">Packs de redirections (+5)</p>
							<p class="text-xs text-slate-400">+0,99 €/mois par pack</p>
						</div>
						<div class="flex items-center gap-3 shrink-0">
							<Button
								variant="secondary"
								size="sm"
								onclick={() => (extraRedirects = Math.max(0, extraRedirects - 1))}
							>
								-
							</Button>
							<span class="w-6 text-center font-bold text-white">{extraRedirects}</span>
							<Button
								variant="secondary"
								size="sm"
								onclick={() => (extraRedirects += 1)}
							>
								+
							</Button>
						</div>
					</div>

					<div class="flex flex-wrap sm:flex-nowrap items-center justify-between gap-4 p-4 rounded-2xl bg-slate-950/50 border border-slate-800">
						<div class="min-w-0">
							<p class="font-semibold text-white text-sm">Packs de QR Codes (+10)</p>
							<p class="text-xs text-slate-400">+0,99 €/mois par pack</p>
						</div>
						<div class="flex items-center gap-3 shrink-0">
							<Button
								variant="secondary"
								size="sm"
								onclick={() => (extraQrCodes = Math.max(0, extraQrCodes - 1))}
							>
								-
							</Button>
							<span class="w-6 text-center font-bold text-white">{extraQrCodes}</span>
							<Button
								variant="secondary"
								size="sm"
								onclick={() => (extraQrCodes += 1)}
							>
								+
							</Button>
						</div>
					</div>
				</div>
			</SectionCard>
		</div>

		<!-- Summary -->
		<div class="lg:col-span-4 space-y-4 min-w-0">
			<SectionCard title="Récapitulatif">
				<div class="space-y-5">
					<div class="space-y-2 text-sm">
						<div class="flex justify-between text-slate-300">
							<span>Formule</span>
							<span class="font-semibold text-white capitalize">{selectedPlan}</span>
						</div>
						<div class="flex justify-between text-slate-300">
							<span>Extensions</span>
							<span class="font-semibold text-white">
								{extensionsMonthly.toFixed(2).replace('.', ',')} €/mois
							</span>
						</div>
						<div class="pt-3 border-t border-slate-800 flex justify-between text-base font-bold text-white">
							<span>Total estimé</span>
							<span>{totalDisplay} €</span>
						</div>
					</div>

					<Button
						variant="primary"
						fullWidth
						loading={submitting}
						disabled={submitting}
						onclick={handleApply}
					>
						{submitting ? 'Traitement...' : 'Valider et continuer'}
					</Button>

					{#if data.subscription.isPremium && data.subscription.premiumSource === 'STRIPE'}
						<Button
							variant="danger"
							size="sm"
							fullWidth
							onclick={() => (cancelModalOpen = true)}
						>
							Résilier mon abonnement
						</Button>
					{/if}
				</div>
			</SectionCard>
		</div>
	</div>
</div>

<ConfirmModal
	bind:open={cancelModalOpen}
	title="Résilier l'abonnement"
	description="Votre abonnement restera actif jusqu'à la fin de la période facturée en cours, puis ne sera pas renouvelé."
	variant="danger"
	confirmLabel="Confirmer la résiliation"
	cancelLabel="Annuler"
	loading={cancelling}
	onConfirm={handleCancelSubscription}
	onCancel={() => (cancelModalOpen = false)}
/>

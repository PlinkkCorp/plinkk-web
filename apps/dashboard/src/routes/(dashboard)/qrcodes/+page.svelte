<script lang="ts">
	import { goto, invalidateAll } from '$app/navigation';
	import PageHeader from '$lib/components/PageHeader.svelte';
	import StatCard from '$lib/components/StatCard.svelte';
	import Modal from '$lib/components/Modal.svelte';
	import { toast } from '$lib/stores/toast.svelte';

	let { data } = $props();

	let selectedPlinkkId = $state(data.plinkks[0]?.id || '');
	let qrToDelete = $state<{ plinkkId: string; id: string; label: string } | null>(null);
	let deleting = $state(false);

	function handleCreate() {
		if (!selectedPlinkkId) return;
		goto(`/qrcode/edit?plinkkId=${encodeURIComponent(selectedPlinkkId)}`);
	}

	function copyLink(shortCode: string) {
		navigator.clipboard?.writeText(`${data.publicUrl}/q/${shortCode}`);
		toast.show('Lien copié dans le presse-papiers !', 'success');
	}

	function downloadQr(plinkkId: string, qrId: string, name: string | null) {
		const fileName = (name || 'qrcode').replace(/[^a-z0-9_-]/gi, '_');
		const link = document.createElement('a');
		link.href = `/api/me/plinkks/${encodeURIComponent(plinkkId)}/qrcodes/${encodeURIComponent(qrId)}/image.png`;
		link.download = `${fileName}.png`;
		document.body.appendChild(link);
		link.click();
		document.body.removeChild(link);
	}

	async function confirmDelete() {
		if (!qrToDelete || deleting) return;
		deleting = true;
		try {
			const res = await fetch(
				`/api/me/plinkks/${encodeURIComponent(qrToDelete.plinkkId)}/qrcodes/${encodeURIComponent(qrToDelete.id)}`,
				{ method: 'DELETE' }
			);
			if (!res.ok) throw new Error('Erreur lors de la suppression');
			toast.show('QR Code supprimé', 'success');
			qrToDelete = null;
			await invalidateAll();
		} catch (err) {
			toast.show(err instanceof Error ? err.message : 'Erreur', 'error');
		} finally {
			deleting = false;
		}
	}

	function formatDate(iso: string) {
		return new Date(iso).toLocaleDateString('fr-FR');
	}
</script>

<svelte:head>
	<title>Codes QR — Plinkk</title>
</svelte:head>

<div class="space-y-8">
	<PageHeader
		title="Codes QR"
		subtitle="Créez et personnalisez vos codes QR pour promouvoir votre page Plinkk."
	>
		{#snippet actions()}
			<div class="flex flex-col sm:flex-row gap-2 sm:items-center w-full sm:w-auto">
				<select
					bind:value={selectedPlinkkId}
					disabled={data.plinkks.length === 0}
					aria-label="Sélection du plinkk"
					class="px-3 py-2.5 rounded-xl bg-slate-800 border border-slate-700 text-sm text-white focus:outline-none focus:border-violet-500 disabled:opacity-50"
				>
					{#if data.plinkks.length > 0}
						{#each data.plinkks as p (p.id)}
							<option value={p.id}>{p.name} ({p.slug})</option>
						{/each}
					{:else}
						<option value="">Aucun plinkk disponible</option>
					{/if}
				</select>

				<button
					type="button"
					onclick={handleCreate}
					disabled={!selectedPlinkkId}
					class="px-4 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-sm font-semibold transition-colors disabled:opacity-50 whitespace-nowrap"
				>
					Nouveau QR code
				</button>
			</div>
		{/snippet}
	</PageHeader>

	<!-- Stats -->
	<div class="grid grid-cols-1 md:grid-cols-2 gap-6">
		<StatCard
			label="Codes QR créés"
			value={data.totalQrCodes}
			subtext="Limite : {data.totalQrCodes}/{data.maxQrCodes}"
			iconBg="bg-violet-500/10"
			iconColor="text-violet-400"
		/>
		<StatCard
			label="Scans totaux"
			value={data.totalScans.toLocaleString('fr-FR')}
			subtext="Lectures cumulées"
			iconBg="bg-emerald-500/10"
			iconColor="text-emerald-400"
		/>
	</div>

	<!-- QR Codes List -->
	<div class="space-y-4">
		<div class="flex items-center justify-between gap-2">
			<h2 class="text-lg font-bold text-white">Tous les codes QR</h2>
			{#if data.totalQrCodes >= data.maxQrCodes * 0.8}
				<a href="/premium" class="text-xs text-violet-400 hover:text-violet-300">
					Augmenter la limite →
				</a>
			{/if}
		</div>

		{#if data.qrCodes.length === 0}
			<div class="text-center py-16 bg-slate-900 border border-slate-800 rounded-2xl px-4">
				<h3 class="text-white font-semibold mb-1">Aucun code QR créé</h3>
				<p class="text-slate-400 text-sm">
					Créez votre premier code QR directement depuis cette page.
				</p>
			</div>
		{:else}
			<div class="grid gap-4">
				{#each data.qrCodes as qr (qr.id)}
					<div class="bg-slate-900 border border-slate-800 rounded-2xl p-5 hover:border-violet-500/30 transition-all group">
						<div class="flex flex-col md:flex-row gap-5 items-start md:items-center">
							<div class="shrink-0 bg-slate-800 rounded-xl p-3 flex items-center justify-center w-24 h-24 sm:w-28 sm:h-28">
								<img
									src="/api/me/plinkks/{qr.plinkkId}/qrcodes/{qr.id}/image.svg"
									alt={qr.name || 'QR Code'}
									class="w-full h-full object-contain"
								/>
							</div>

							<div class="flex-1 min-w-0">
								<h3 class="font-bold text-white text-lg group-hover:text-violet-400 transition-colors truncate">
									{qr.name || 'Sans nom'}
								</h3>
								<div class="mt-2 space-y-1 text-sm">
									<p class="text-slate-400 truncate">
										<span class="font-medium text-slate-300">Cible :</span>
										{#if qr.targetType === 'PLINKK_PAGE' && qr.plinkk}
											Page Plinkk "{qr.plinkk.name}" (<span class="text-violet-400">{qr.plinkk.slug}</span>)
										{:else if qr.targetType === 'PLINKK_PAGE'}
											Page Plinkk
										{:else if qr.targetType === 'PROFILE'}
											Profil utilisateur
										{:else if qr.targetType === 'CUSTOM_URL'}
											URL personnalisée
										{:else}
											Redirection
										{/if}
									</p>
									<p class="text-slate-500">
										<span class="font-medium text-slate-400">Lectures :</span>
										{(qr.scansCount || 0).toLocaleString('fr-FR')}
									</p>
									<p class="text-slate-500">
										<span class="font-medium text-slate-400">Créé :</span>
										{formatDate(qr.createdAt)}
									</p>
								</div>
							</div>

							<div class="flex flex-wrap gap-2 w-full md:w-auto">
								<button
									type="button"
									onclick={() => copyLink(qr.shortCode)}
									class="px-3 py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-lg text-xs font-medium transition-colors flex-1 md:flex-none"
								>
									Copier
								</button>
								<button
									type="button"
									disabled={!qr.plinkkId}
									onclick={() => qr.plinkkId && downloadQr(qr.plinkkId, qr.id, qr.name)}
									class="px-3 py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-lg text-xs font-medium transition-colors flex-1 md:flex-none disabled:opacity-50"
								>
									DL
								</button>
								{#if qr.plinkkId}
									<a
										href="/qrcode/edit?plinkkId={encodeURIComponent(qr.plinkkId)}&qrId={encodeURIComponent(qr.id)}"
										class="px-3 py-2 bg-violet-600 hover:bg-violet-500 text-white rounded-lg text-xs font-medium transition-colors text-center flex-1 md:flex-none"
									>
										Éditer
									</a>
								{/if}
								<button
									type="button"
									disabled={!qr.plinkkId}
									onclick={() =>
										qr.plinkkId &&
										(qrToDelete = {
											plinkkId: qr.plinkkId,
											id: qr.id,
											label: qr.name || 'ce QR Code'
										})}
									class="px-3 py-2 bg-rose-600/20 hover:bg-rose-600/30 text-rose-400 rounded-lg text-xs font-medium transition-colors flex-1 md:flex-none disabled:opacity-50"
								>
									Suppr
								</button>
							</div>
						</div>
					</div>
				{/each}
			</div>
		{/if}
	</div>
</div>

<Modal
	open={qrToDelete !== null}
	title="Supprimer ce QR Code"
	onclose={() => (qrToDelete = null)}
>
	<p class="text-sm text-slate-300">
		Êtes-vous sûr de vouloir supprimer le QR Code « {qrToDelete?.label} » ?
	</p>
	{#snippet footer()}
		<button
			type="button"
			onclick={() => (qrToDelete = null)}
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

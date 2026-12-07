<script lang="ts">
	import { goto, invalidateAll } from '$app/navigation';
	import { Button, ConfirmModal, EmptyState, FormSelect, StatTile } from '@kotbo/ui';
	import PageHeader from '$lib/components/PageHeader.svelte';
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

<div class="space-y-8 min-w-0">
	<PageHeader
		title="Codes QR"
		subtitle="Créez et personnalisez vos codes QR pour promouvoir votre page Plinkk."
	>
		{#snippet actions()}
			<div class="flex flex-col sm:flex-row gap-2 sm:items-center w-full sm:w-auto">
				<FormSelect
					bind:value={selectedPlinkkId}
					disabled={data.plinkks.length === 0}
					ariaLabel="Sélection du plinkk"
				>
					{#if data.plinkks.length > 0}
						{#each data.plinkks as p (p.id)}
							<option value={p.id}>{p.name} ({p.slug})</option>
						{/each}
					{:else}
						<option value="">Aucun plinkk disponible</option>
					{/if}
				</FormSelect>

				<Button
					variant="primary"
					icon="add"
					onclick={handleCreate}
					disabled={!selectedPlinkkId}
				>
					Nouveau QR code
				</Button>
			</div>
		{/snippet}
	</PageHeader>

	<!-- Stats -->
	<div class="grid grid-cols-1 md:grid-cols-2 gap-6">
		<StatTile
			icon="QrCode"
			variant="primary"
			value={data.totalQrCodes}
			label="Codes QR créés ({data.totalQrCodes}/{data.maxQrCodes})"
		/>
		<StatTile
			icon="ScanLine"
			variant="success"
			value={data.totalScans.toLocaleString('fr-FR')}
			label="Scans totaux"
		/>
	</div>

	<!-- QR Codes List -->
	<div class="space-y-4">
		<div class="flex flex-wrap items-center justify-between gap-2">
			<h2 class="text-lg font-bold text-white">Tous les codes QR</h2>
			{#if data.totalQrCodes >= data.maxQrCodes * 0.8}
				<a href="/premium" class="text-xs text-violet-400 hover:text-violet-300">
					Augmenter la limite →
				</a>
			{/if}
		</div>

		{#if data.qrCodes.length === 0}
			<EmptyState
				icon="QrCode"
				title="Aucun code QR créé"
				description="Créez votre premier code QR directement depuis cette page."
			/>
		{:else}
			<div class="grid gap-4">
				{#each data.qrCodes as qr (qr.id)}
					<div class="bg-slate-900 border border-slate-800 rounded-2xl p-5 hover:border-violet-500/30 transition-all group min-w-0">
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
								<Button
									variant="secondary"
									size="sm"
									onclick={() => copyLink(qr.shortCode)}
								>
									Copier
								</Button>
								<Button
									variant="secondary"
									size="sm"
									disabled={!qr.plinkkId}
									onclick={() => qr.plinkkId && downloadQr(qr.plinkkId, qr.id, qr.name)}
								>
									DL
								</Button>
								{#if qr.plinkkId}
									<Button
										variant="primary"
										size="sm"
										href="/qrcode/edit?plinkkId={encodeURIComponent(qr.plinkkId)}&qrId={encodeURIComponent(qr.id)}"
									>
										Éditer
									</Button>
								{/if}
								<Button
									variant="danger"
									size="sm"
									disabled={!qr.plinkkId}
									onclick={() =>
										qr.plinkkId &&
										(qrToDelete = {
											plinkkId: qr.plinkkId,
											id: qr.id,
											label: qr.name || 'ce QR Code'
										})}
								>
									Suppr
								</Button>
							</div>
						</div>
					</div>
				{/each}
			</div>
		{/if}
	</div>
</div>

<ConfirmModal
	open={qrToDelete !== null}
	title="Supprimer ce QR Code"
	description="Êtes-vous sûr de vouloir supprimer le QR Code « {qrToDelete?.label ?? ''} » ?"
	variant="danger"
	confirmLabel="Supprimer"
	cancelLabel="Annuler"
	loading={deleting}
	onConfirm={confirmDelete}
	onCancel={() => (qrToDelete = null)}
/>

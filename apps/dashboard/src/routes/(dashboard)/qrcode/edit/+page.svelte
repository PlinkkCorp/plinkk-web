<script lang="ts">
	import { onMount } from 'svelte';
	import PageHeader from '$lib/components/PageHeader.svelte';
	import Modal from '$lib/components/Modal.svelte';
	import { toast } from '$lib/stores/toast.svelte';

	let { data } = $props();

	const PLINKK_LOGO_URL = 'https://cdn.plinkk.fr/plinkk-image/logo.svg';

	const PRESETS: Record<string, { foreground: string; eye: string; background: string } | null> = {
		custom: null,
		plinkk: { foreground: '#111827', eye: '#7c3aed', background: '#ffffff' },
		midnight: { foreground: '#e2e8f0', eye: '#38bdf8', background: '#0f172a' },
		forest: { foreground: '#14532d', eye: '#166534', background: '#f0fdf4' },
		sunset: { foreground: '#9a3412', eye: '#ea580c', background: '#fff7ed' },
		mono: { foreground: '#000000', eye: '#000000', background: '#ffffff' }
	};

	interface QrCodeItem {
		id: string;
		name: string | null;
		targetType: 'PLINKK_PAGE' | 'PROFILE' | 'CUSTOM_URL';
		targetUrl?: string | null;
		shareUrl?: string | null;
		foregroundHex?: string | null;
		eyeHex?: string | null;
		backgroundHex?: string | null;
		rounded?: boolean;
		margin?: number | null;
		errorCorrectionLevel?: 'L' | 'M' | 'Q' | 'H';
		preset?: string | null;
		includeImage?: boolean;
		imageUrl?: string | null;
		imageSize?: number | null;
		logoColor?: string | null;
	}

	let qrCodes = $state<QrCodeItem[]>([]);
	let loadingList = $state(true);

	// Form state
	let qrCodeId = $state<string>('');
	let name = $state('');
	let targetType = $state<'PLINKK_PAGE' | 'PROFILE' | 'CUSTOM_URL'>('PLINKK_PAGE');
	let customUrl = $state('');
	let foregroundHex = $state('#111827');
	let eyeHex = $state('#7c3aed');
	let backgroundHex = $state('#ffffff');
	let rounded = $state(false);
	let margin = $state(2);
	let errorCorrectionLevel = $state<'L' | 'M' | 'Q' | 'H'>('M');
	let preset = $state('plinkk');
	let includeImage = $state(true);
	let imageUrl = $state(PLINKK_LOGO_URL);
	let imageSize = $state(25);
	let logoColor = $state('#7c3aed');

	let shareUrl = $state('');
	let previewSvg = $state('');
	let previewError = $state('');
	let previewTargetUrl = $state('');
	let saveStatus = $state('Autosave activé pour les modifications.');
	let saving = $state(false);

	// Library modal
	let libraryOpen = $state(false);
	let libraryLoading = $state(false);
	let libraryUploads = $state<Array<{ url: string; name?: string }>>([]);
	let fileInput = $state<HTMLInputElement | null>(null);

	let previewController: AbortController | null = null;
	let autoSaveTimer: ReturnType<typeof setTimeout> | null = null;
	let suspendAutoSave = false;

	const isSvgLogo = $derived(
		Boolean(imageUrl) && (/^data:image\/svg\+xml/i.test(imageUrl) || /\.svg([?#].*)?$/i.test(imageUrl))
	);
	const displayPreviewLink = $derived(shareUrl || previewTargetUrl || '#');

	onMount(() => {
		loadQRCodes();
		return () => {
			if (previewController) previewController.abort();
			if (autoSaveTimer) clearTimeout(autoSaveTimer);
		};
	});

	function buildPayload() {
		return {
			name,
			targetType,
			customUrl: targetType === 'CUSTOM_URL' ? customUrl : undefined,
			foregroundHex,
			eyeHex,
			backgroundHex,
			rounded,
			margin: Number(margin),
			errorCorrectionLevel,
			preset,
			includeImage,
			imageUrl: includeImage ? imageUrl : undefined,
			imageSize: Number(imageSize),
			logoColor
		};
	}

	async function renderPreview() {
		try {
			if (previewController) previewController.abort();
			previewController = new AbortController();

			const response = await fetch(
				`/api/me/plinkks/${encodeURIComponent(data.plinkk.id)}/qrcodes/preview.svg`,
				{
					method: 'POST',
					headers: { 'Content-Type': 'application/json' },
					body: JSON.stringify({
						qrId: qrCodeId || undefined,
						...buildPayload(),
						size: 384
					}),
					signal: previewController.signal
				}
			);

			if (!response.ok) {
				const err = await response.json().catch(() => ({}));
				throw new Error(err.error || 'Impossible de générer la prévisualisation.');
			}

			previewTargetUrl = response.headers.get('x-qr-target-url') || '';
			previewSvg = await response.text();
			previewError = '';
		} catch (err: any) {
			if (err?.name === 'AbortError') return;
			previewError = err?.message || 'Impossible de générer la prévisualisation.';
		}
	}

	function scheduleAutoSave() {
		if (suspendAutoSave || saving) return;
		if (!qrCodeId) {
			saveStatus = 'Nouveau QR : cliquez sur Créer pour initialiser.';
			return;
		}
		saveStatus = 'Modifications en attente...';
		if (autoSaveTimer) clearTimeout(autoSaveTimer);
		autoSaveTimer = setTimeout(() => {
			saveQr(false).catch((err) => {
				saveStatus = `Erreur autosave: ${err instanceof Error ? err.message : 'Erreur'}`;
			});
		}, 700);
	}

	function onFieldChange() {
		renderPreview();
		scheduleAutoSave();
	}

	function applyPreset(key: string) {
		preset = key;
		const p = PRESETS[key];
		if (p) {
			foregroundHex = p.foreground;
			eyeHex = p.eye;
			backgroundHex = p.background;
			if (key !== 'custom') {
				includeImage = true;
				imageUrl = PLINKK_LOGO_URL;
			}
		}
		onFieldChange();
	}

	function resetForm() {
		suspendAutoSave = true;
		qrCodeId = '';
		name = '';
		targetType = 'PLINKK_PAGE';
		customUrl = '';
		foregroundHex = '#111827';
		eyeHex = '#7c3aed';
		backgroundHex = '#ffffff';
		rounded = false;
		margin = 2;
		errorCorrectionLevel = 'M';
		preset = 'plinkk';
		includeImage = true;
		imageUrl = PLINKK_LOGO_URL;
		imageSize = 25;
		logoColor = '#7c3aed';
		shareUrl = '';
		saveStatus = 'Nouveau QR : cliquez sur Créer pour initialiser.';
		suspendAutoSave = false;
		renderPreview();
	}

	function fillFormForEdit(item: QrCodeItem) {
		suspendAutoSave = true;
		qrCodeId = item.id;
		name = item.name || '';
		targetType = item.targetType || 'PLINKK_PAGE';
		customUrl = item.targetType === 'CUSTOM_URL' ? item.targetUrl || '' : '';
		foregroundHex = item.foregroundHex || '#111827';
		eyeHex = item.eyeHex || '#111827';
		backgroundHex = item.backgroundHex || '#ffffff';
		rounded = Boolean(item.rounded);
		margin = item.margin ?? 2;
		errorCorrectionLevel = item.errorCorrectionLevel || 'M';
		preset = item.preset || 'custom';
		includeImage = Boolean(item.includeImage);
		imageUrl = item.imageUrl || '';
		imageSize = item.imageSize ?? 25;
		logoColor = item.logoColor || '#7c3aed';
		shareUrl = item.shareUrl || '';
		saveStatus = 'Autosave activé pour les modifications.';
		suspendAutoSave = false;
		renderPreview();
	}

	async function loadQRCodes() {
		loadingList = true;
		try {
			const res = await fetch(`/api/me/plinkks/${encodeURIComponent(data.plinkk.id)}/qrcodes`);
			if (!res.ok) throw new Error('Erreur de chargement des QR codes');
			const json = await res.json();
			qrCodes = json.items || [];

			if (data.initialQrId) {
				const selected = qrCodes.find((e) => e.id === data.initialQrId);
				if (selected) {
					fillFormForEdit(selected);
					return;
				}
			}
			if (qrCodes[0]) {
				fillFormForEdit(qrCodes[0]);
			} else {
				resetForm();
			}
		} catch (err) {
			toast.show(err instanceof Error ? err.message : 'Erreur chargement', 'error');
		} finally {
			loadingList = false;
		}
	}

	async function saveQr(forceCreate = false) {
		if (!qrCodeId && !forceCreate) return;
		const method = qrCodeId ? 'PATCH' : 'POST';
		const url = qrCodeId
			? `/api/me/plinkks/${encodeURIComponent(data.plinkk.id)}/qrcodes/${encodeURIComponent(qrCodeId)}`
			: `/api/me/plinkks/${encodeURIComponent(data.plinkk.id)}/qrcodes`;

		saving = true;
		saveStatus = 'Enregistrement...';
		try {
			const res = await fetch(url, {
				method,
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify(buildPayload())
			});
			if (!res.ok) {
				const err = await res.json().catch(() => ({}));
				throw new Error(err.error || 'Erreur lors de la sauvegarde');
			}
			const saved = await res.json().catch(() => null);
			if (!qrCodeId && saved?.item?.id) {
				qrCodeId = saved.item.id;
			}
			await loadQRCodes();
			saveStatus = '✅ Modifications enregistrées';
			if (forceCreate) toast.show('QR Code enregistré', 'success');
		} finally {
			saving = false;
		}
	}

	async function handleSubmit(e: SubmitEvent) {
		e.preventDefault();
		try {
			await saveQr(true);
		} catch (err) {
			toast.show(err instanceof Error ? err.message : 'Erreur', 'error');
		}
	}

	async function handleFileUpload(e: Event) {
		const input = e.currentTarget as HTMLInputElement;
		const file = input.files?.[0];
		if (!file) return;
		try {
			const fd = new FormData();
			fd.append('file', file);
			const res = await fetch('/api/me/upload?field=iconUrl', { method: 'POST', body: fd });
			if (!res.ok) throw new Error('upload_failed');
			const json = await res.json();
			if (!json?.url) throw new Error('upload_failed');
			includeImage = true;
			imageUrl = json.url;
			onFieldChange();
			toast.show('Logo importé', 'success');
		} catch {
			toast.show("Erreur lors de l'upload du logo", 'error');
		} finally {
			input.value = '';
		}
	}

	async function openLibrary() {
		libraryOpen = true;
		libraryLoading = true;
		try {
			const res = await fetch('/api/me/uploads');
			if (!res.ok) throw new Error('Erreur chargement');
			const json = await res.json();
			libraryUploads = json.uploads || [];
		} catch {
			libraryUploads = [];
			toast.show('Impossible de charger la bibliothèque', 'error');
		} finally {
			libraryLoading = false;
		}
	}

	function downloadPng() {
		if (!qrCodeId) {
			toast.show("Veuillez d'abord créer le QR Code.", 'warning');
			return;
		}
		const fileName = (name || 'QR_Code').replace(/[^a-z0-9_-]/gi, '_');
		const link = document.createElement('a');
		link.href = `/api/me/plinkks/${encodeURIComponent(data.plinkk.id)}/qrcodes/${encodeURIComponent(qrCodeId)}/image.png`;
		link.download = `${fileName}.png`;
		document.body.appendChild(link);
		link.click();
		document.body.removeChild(link);
	}
</script>

<svelte:head>
	<title>Édition QR Code — Plinkk</title>
</svelte:head>

<div class="space-y-6">
	<PageHeader
		title="Édition QR Code"
		subtitle="Plinkk : {data.plinkk.name} ({data.plinkk.slug})"
	>
		{#snippet actions()}
			<a
				href="/qrcodes"
				class="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-sm font-medium border border-slate-700 transition-colors"
			>
				← Retour aux QR codes
			</a>
		{/snippet}
	</PageHeader>

	<section class="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
		<!-- Sidebar list -->
		<div class="xl:col-span-4 bg-slate-900 border border-slate-800 rounded-3xl p-5">
			<div class="flex items-center justify-between mb-4">
				<h2 class="text-lg font-bold text-white">Mes QR codes</h2>
				<button
					type="button"
					onclick={resetForm}
					class="px-3 py-2 text-xs font-semibold rounded-xl bg-violet-600 hover:bg-violet-500 text-white transition-colors"
				>
					Nouveau
				</button>
			</div>

			{#if loadingList}
				<p class="text-sm text-slate-400 py-6 text-center">Chargement...</p>
			{:else if qrCodes.length === 0}
				<div class="text-center py-8 text-slate-400 bg-slate-800/40 rounded-xl border border-slate-800 text-sm">
					Aucun QR code pour ce Plinkk.
				</div>
			{:else}
				<div class="space-y-2.5 max-h-[420px] overflow-y-auto pr-1">
					{#each qrCodes as item (item.id)}
						<button
							type="button"
							onclick={() => fillFormForEdit(item)}
							class="w-full text-left rounded-xl p-3 border transition-colors {qrCodeId === item.id
								? 'bg-violet-500/10 border-violet-500/40'
								: 'bg-slate-800/70 border-slate-700 hover:border-violet-500/40'}"
						>
							<p class="text-sm font-semibold text-white truncate">{item.name || 'Sans nom'}</p>
							<p class="text-xs text-slate-400 mt-0.5">{item.targetType}</p>
							{#if item.shareUrl}
								<p class="text-xs text-slate-500 mt-0.5 truncate">{item.shareUrl}</p>
							{/if}
						</button>
					{/each}
				</div>
			{/if}
		</div>

		<!-- Editor Form -->
		<div class="xl:col-span-5 bg-slate-900 border border-slate-800 rounded-3xl p-5 sm:p-6">
			<form onsubmit={handleSubmit} class="space-y-5">
				<div>
					<label for="qrCodeName" class="block text-sm font-medium text-white mb-2">
						Nom du QR Code
					</label>
					<input
						id="qrCodeName"
						type="text"
						bind:value={name}
						oninput={onFieldChange}
						placeholder="Ex: Promotion Été 2026"
						class="w-full px-4 py-3 bg-slate-800 border border-slate-700 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:border-violet-500"
					/>
				</div>

				<div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
					<div>
						<label for="qrCodeTargetType" class="block text-sm font-medium text-white mb-2">
							Cible
						</label>
						<select
							id="qrCodeTargetType"
							bind:value={targetType}
							onchange={onFieldChange}
							class="w-full px-4 py-3 bg-slate-800 border border-slate-700 rounded-xl text-white focus:outline-none focus:border-violet-500"
						>
							<option value="PLINKK_PAGE">Ma page Plinkk</option>
							<option value="PROFILE">Mon profil</option>
							<option value="CUSTOM_URL">URL personnalisée</option>
						</select>
					</div>

					<div>
						<label for="qrCodeMargin" class="block text-sm font-medium text-white mb-2">
							Marge ({margin})
						</label>
						<input
							id="qrCodeMargin"
							type="range"
							min="0"
							max="8"
							bind:value={margin}
							oninput={onFieldChange}
							class="w-full h-2 mt-3 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-violet-600"
						/>
					</div>
				</div>

				{#if targetType === 'CUSTOM_URL'}
					<div>
						<label for="qrCodeCustomUrl" class="block text-sm font-medium text-white mb-2">
							URL personnalisée
						</label>
						<input
							id="qrCodeCustomUrl"
							type="url"
							bind:value={customUrl}
							oninput={onFieldChange}
							placeholder="https://example.com"
							class="w-full px-4 py-3 bg-slate-800 border border-slate-700 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:border-violet-500"
						/>
					</div>
				{/if}

				<div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
					<div>
						<label for="fgColor" class="block text-xs font-medium text-white mb-1.5">Modules</label>
						<div class="flex items-center gap-2">
							<input
								id="fgColor"
								type="color"
								bind:value={foregroundHex}
								oninput={onFieldChange}
								class="w-10 h-10 rounded-lg border border-slate-700 cursor-pointer"
							/>
							<span class="text-xs text-slate-400 font-mono">{foregroundHex}</span>
						</div>
					</div>
					<div>
						<label for="eyeColor" class="block text-xs font-medium text-white mb-1.5">Yeux</label>
						<div class="flex items-center gap-2">
							<input
								id="eyeColor"
								type="color"
								bind:value={eyeHex}
								oninput={onFieldChange}
								class="w-10 h-10 rounded-lg border border-slate-700 cursor-pointer"
							/>
							<span class="text-xs text-slate-400 font-mono">{eyeHex}</span>
						</div>
					</div>
					<div>
						<label for="bgColor" class="block text-xs font-medium text-white mb-1.5">Fond</label>
						<div class="flex items-center gap-2">
							<input
								id="bgColor"
								type="color"
								bind:value={backgroundHex}
								oninput={onFieldChange}
								class="w-10 h-10 rounded-lg border border-slate-700 cursor-pointer"
							/>
							<span class="text-xs text-slate-400 font-mono">{backgroundHex}</span>
						</div>
					</div>
				</div>

				<div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
					<div>
						<label for="qrCorrection" class="block text-sm font-medium text-white mb-2">
							Niveau de correction
						</label>
						<select
							id="qrCorrection"
							bind:value={errorCorrectionLevel}
							onchange={onFieldChange}
							class="w-full px-4 py-3 bg-slate-800 border border-slate-700 rounded-xl text-white text-sm focus:outline-none focus:border-violet-500"
						>
							<option value="L">L - 7% (Low)</option>
							<option value="M">M - 15% (Medium)</option>
							<option value="Q">Q - 25% (Quartile)</option>
							<option value="H">H - 30% (High)</option>
						</select>
					</div>

					<div>
						<label for="qrPreset" class="block text-sm font-medium text-white mb-2">
							Preset couleur
						</label>
						<select
							id="qrPreset"
							value={preset}
							onchange={(e) => applyPreset(e.currentTarget.value)}
							class="w-full px-4 py-3 bg-slate-800 border border-slate-700 rounded-xl text-white text-sm focus:outline-none focus:border-violet-500"
						>
							<option value="custom">Personnalisé</option>
							<option value="plinkk">Plinkk</option>
							<option value="midnight">Midnight</option>
							<option value="forest">Forest</option>
							<option value="sunset">Sunset</option>
							<option value="mono">Noir & Blanc</option>
						</select>
					</div>
				</div>

				<!-- Logo section -->
				<div class="border border-slate-800 rounded-xl p-4 space-y-4">
					<label class="inline-flex items-center gap-2 text-sm text-white cursor-pointer">
						<input
							type="checkbox"
							bind:checked={includeImage}
							onchange={onFieldChange}
							class="accent-violet-600"
						/>
						Ajouter un logo/image au centre
					</label>

					{#if includeImage}
						<div class="space-y-4">
							<input
								bind:this={fileInput}
								type="file"
								accept="image/*,.svg"
								onchange={handleFileUpload}
								class="hidden"
							/>
							<div>
								<div class="flex flex-wrap gap-2">
									<button
										type="button"
										onclick={() => fileInput?.click()}
										class="px-3 py-2 text-xs font-medium rounded-lg bg-slate-800 border border-slate-700 text-white hover:bg-slate-700"
									>
										Upload image
									</button>
									<button
										type="button"
										onclick={openLibrary}
										class="px-3 py-2 text-xs font-medium rounded-lg bg-slate-800 border border-slate-700 text-white hover:bg-slate-700"
									>
										Bibliothèque
									</button>
									<button
										type="button"
										onclick={() => {
											imageUrl = '';
											includeImage = false;
											onFieldChange();
										}}
										class="px-3 py-2 text-xs font-medium rounded-lg bg-slate-900 border border-slate-700 text-slate-300 hover:text-white"
									>
										Supprimer
									</button>
								</div>
								<p class="text-xs text-slate-400 mt-2 break-all">
									{imageUrl || 'Aucune image sélectionnée'}
								</p>
							</div>

							{#if isSvgLogo}
								<div>
									<label for="logoColor" class="block text-xs font-medium text-white mb-1.5">
										Couleur logo SVG
									</label>
									<div class="flex items-center gap-2">
										<input
											id="logoColor"
											type="color"
											bind:value={logoColor}
											oninput={onFieldChange}
											class="w-10 h-10 rounded-lg border border-slate-700 cursor-pointer"
										/>
										<span class="text-xs text-slate-400 font-mono">{logoColor}</span>
									</div>
								</div>
							{/if}

							<div>
								<label for="logoSize" class="block text-xs font-medium text-white mb-1.5">
									Taille logo ({imageSize}%)
								</label>
								<input
									id="logoSize"
									type="range"
									min="10"
									max="40"
									bind:value={imageSize}
									oninput={onFieldChange}
									class="w-full h-2 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-violet-600"
								/>
							</div>
						</div>
					{/if}
				</div>

				<label class="inline-flex items-center gap-2 text-sm text-white cursor-pointer">
					<input
						type="checkbox"
						bind:checked={rounded}
						onchange={onFieldChange}
						class="accent-violet-600"
					/>
					Modules arrondis
				</label>

				<div class="flex flex-wrap gap-3 pt-2">
					<button
						type="submit"
						disabled={saving}
						class="px-5 py-2.5 bg-violet-600 hover:bg-violet-500 text-white rounded-xl text-sm font-semibold transition-colors disabled:opacity-50"
					>
						{qrCodeId ? 'Enregistrer les modifications' : 'Créer le QR Code'}
					</button>
					<button
						type="button"
						onclick={resetForm}
						class="px-4 py-2.5 bg-slate-800 border border-slate-700 text-white rounded-xl text-sm font-medium hover:bg-slate-700"
					>
						Réinitialiser
					</button>
				</div>
				<p class="text-xs text-slate-400">{saveStatus}</p>
			</form>
		</div>

		<!-- Live Preview -->
		<div class="xl:col-span-3 xl:sticky xl:top-20 space-y-4">
			<div class="bg-slate-900 border border-slate-800 rounded-3xl p-5">
				<p class="text-sm font-semibold text-white mb-3">Prévisualisation en direct</p>
				<div class="bg-slate-800 rounded-xl p-4 flex items-center justify-center min-h-[260px]">
					{#if previewError}
						<p class="text-sm text-rose-400 text-center">{previewError}</p>
					{:else if previewSvg}
						<div class="w-full max-w-[240px] {rounded ? 'rounded-2xl overflow-hidden' : ''}">
							{@html previewSvg}
						</div>
					{:else}
						<p class="text-sm text-slate-400">Chargement...</p>
					{/if}
				</div>

				<div class="mt-4 pt-4 border-t border-slate-800">
					<p class="text-xs text-slate-400 mb-1">Lien du QR code</p>
					<a
						href={displayPreviewLink}
						target="_blank"
						rel="noopener noreferrer"
						class="text-xs text-violet-400 hover:text-violet-300 break-all"
					>
						{displayPreviewLink}
					</a>
				</div>

				<div class="mt-4 pt-4 border-t border-slate-800">
					<button
						type="button"
						onclick={downloadPng}
						class="w-full px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-white rounded-xl text-sm font-medium transition-colors"
					>
						Télécharger en PNG
					</button>
				</div>
			</div>
		</div>
	</section>
</div>

<Modal
	open={libraryOpen}
	title="Bibliothèque d'images"
	maxWidth="max-w-3xl"
	onclose={() => (libraryOpen = false)}
>
	{#if libraryLoading}
		<p class="text-sm text-slate-400 py-8 text-center">Chargement...</p>
	{:else if libraryUploads.length === 0}
		<p class="text-sm text-slate-400 py-8 text-center">Aucune image dans la bibliothèque.</p>
	{:else}
		<div class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 max-h-[60vh] overflow-y-auto">
			{#each libraryUploads as item (item.url)}
				<button
					type="button"
					onclick={() => {
						includeImage = true;
						imageUrl = item.url;
						libraryOpen = false;
						onFieldChange();
					}}
					class="p-2 rounded-xl border border-slate-700 bg-slate-950 hover:border-violet-500/50 transition-colors text-left"
				>
					<img src={item.url} alt={item.name || 'Upload'} class="w-full h-20 object-contain rounded-lg bg-slate-800" />
					<p class="text-[11px] text-slate-400 mt-2 truncate">{item.name || 'Image'}</p>
				</button>
			{/each}
		</div>
	{/if}
</Modal>

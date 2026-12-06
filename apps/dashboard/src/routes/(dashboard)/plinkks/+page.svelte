<script lang="ts">
	import { goto, invalidateAll } from '$app/navigation';
	import PageHeader from '$lib/components/PageHeader.svelte';
	import Modal from '$lib/components/Modal.svelte';
	import { toast } from '$lib/stores/toast.svelte';

	let { data } = $props();

	const plinkks = $derived(data.plinkks);
	const maxPages = $derived(data.maxPages);
	const limitReached = $derived(plinkks.length >= maxPages);

	let openMenuId = $state<string | null>(null);

	// Create modal state
	let createOpen = $state(false);
	let newSlug = $state('');
	let createError = $state<string | null>(null);
	let showUpgradeHint = $state(false);
	let creating = $state(false);

	// Delete modal state
	let deleteTarget = $state<{ id: string; slug: string } | null>(null);
	let deleting = $state(false);

	// Export modal state
	let exportTargetId = $state<string | null>(null);
	let includeImages = $state(true);
	let includeIcons = $state(true);
	let includeCanva = $state(true);
	let exporting = $state(false);

	// Track broken avatar images cleanly without inline script hacks
	let brokenImages = $state<Record<string, boolean>>({});

	function openCreateModal() {
		newSlug = '';
		createError = null;
		showUpgradeHint = false;
		createOpen = true;
	}

	async function handleCreate(e: SubmitEvent) {
		e.preventDefault();
		const trimmed = newSlug.trim();
		if (!trimmed) {
			createError = 'Veuillez saisir un identifiant (slug).';
			return;
		}
		if (!/^[a-zA-Z0-9-_]+$/.test(trimmed)) {
			createError = 'Lettres, chiffres, tirets et underscores uniquement.';
			return;
		}

		creating = true;
		createError = null;
		showUpgradeHint = false;

		try {
			const res = await fetch('/api/me/plinkks', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ slug: trimmed })
			});

			if (res.ok) {
				const created = await res.json();
				toast.show('Plinkk créé avec succès !', 'success');
				createOpen = false;
				await goto(`/edit?plinkkId=${encodeURIComponent(created.id)}`);
			} else {
				const err = await res.json().catch(() => ({}));
				if (err.error === 'max_pages_reached' && err.canUpgrade) {
					createError = err.message || 'Limite de pages atteinte pour votre offre.';
					showUpgradeHint = true;
				} else {
					createError = err.message || err.error || 'Erreur lors de la création';
				}
			}
		} catch {
			createError = 'Erreur réseau';
		} finally {
			creating = false;
		}
	}

	async function handleDelete(e: SubmitEvent) {
		e.preventDefault();
		if (!deleteTarget) return;

		deleting = true;
		try {
			const res = await fetch(`/api/me/plinkks/${encodeURIComponent(deleteTarget.id)}`, {
				method: 'DELETE'
			});

			if (res.ok) {
				toast.show('Plinkk supprimé', 'success');
				deleteTarget = null;
				await invalidateAll();
			} else {
				const err = await res.json().catch(() => ({}));
				toast.show(err.error || 'Erreur lors de la suppression', 'error');
			}
		} catch {
			toast.show('Erreur réseau', 'error');
		} finally {
			deleting = false;
		}
	}

	async function handleExport(e: SubmitEvent) {
		e.preventDefault();
		if (!exportTargetId) return;

		const params = new URLSearchParams();
		if (includeImages) params.append('includeImages', 'true');
		if (includeIcons) params.append('includeIcons', 'true');
		if (includeCanva) params.append('includeCanva', 'true');

		exporting = true;
		try {
			const res = await fetch(`/api/me/plinkks/${encodeURIComponent(exportTargetId)}/export.zip?${params.toString()}`);
			if (res.ok) {
				const blob = await res.blob();
				const url = window.URL.createObjectURL(blob);
				const a = document.createElement('a');
				a.href = url;
				a.download = `plinkk-${exportTargetId}.zip`;
				document.body.appendChild(a);
				a.click();
				a.remove();
				window.URL.revokeObjectURL(url);
				toast.show('Export téléchargé', 'success');
				exportTargetId = null;
			} else {
				const err = await res.json().catch(() => ({}));
				const msg = err.details ? `${err.error}: ${err.details}` : (err.error || "Erreur lors de l'export");
				toast.show(msg, 'error', 5000);
			}
		} catch {
			toast.show('Erreur réseau', 'error');
		} finally {
			exporting = false;
		}
	}
</script>

<svelte:head>
	<title>Mes Plinkks — Plinkk</title>
</svelte:head>

<svelte:window onclick={() => (openMenuId = null)} />

<div class="space-y-6">
	<PageHeader title="Mes Plinkks" subtitle="Gérez vos pages et créez-en de nouvelles.">
		{#snippet actions()}
			{#if limitReached}
				<a
					href="/premium"
					class="flex items-center gap-2 px-4 py-2.5 text-sm font-medium rounded-xl bg-slate-800 border border-slate-700 text-slate-300 hover:bg-slate-700/70 transition-colors"
				>
					<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
						<path d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
					</svg>
					<span>Limite atteinte ({maxPages})</span>
				</a>
			{:else}
				<button
					type="button"
					onclick={openCreateModal}
					class="flex items-center gap-2 px-4 py-2.5 text-sm font-medium rounded-xl bg-violet-600 hover:bg-violet-500 text-white shadow-lg shadow-violet-900/20 transition-all hover:scale-[1.02]"
				>
					<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
						<line x1="12" y1="5" x2="12" y2="19" />
						<line x1="5" y1="12" x2="19" y2="12" />
					</svg>
					<span>Créer un Plinkk</span>
				</button>
			{/if}
		{/snippet}
	</PageHeader>

	{#if limitReached}
		<div class="bg-gradient-to-r from-violet-900/40 to-fuchsia-900/40 border border-violet-500/30 rounded-2xl p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
			<div class="flex items-center gap-4 min-w-0">
				<div class="p-3 bg-violet-600/20 rounded-xl text-violet-300 shrink-0">
					<svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
						<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 10V3L4 14h7v7l9-11h-7z" />
					</svg>
				</div>
				<div class="min-w-0">
					<h3 class="font-bold text-white text-base sm:text-lg">Débloquez plus de pages Plinkk</h3>
					<p class="text-slate-300 text-sm">Vous avez atteint la limite de votre plan ({maxPages}). Passez Premium pour créer plus de pages !</p>
				</div>
			</div>
			<a
				href="/premium"
				class="px-6 py-2.5 bg-white text-violet-900 font-bold rounded-xl hover:bg-slate-200 transition-colors shadow-lg shadow-black/20 whitespace-nowrap text-sm text-center shrink-0"
			>
				Passer Premium
			</a>
		</div>
	{/if}

	{#if plinkks.length > 0}
		<div class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
			{#each plinkks as plinkk (plinkk.id)}
				<div class="group relative bg-slate-900 border border-slate-800 rounded-3xl p-6 hover:border-violet-500/50 transition-all duration-300 hover:shadow-xl hover:shadow-violet-900/10 flex flex-col justify-between min-w-0">
					<div class="flex items-start justify-between gap-3 mb-6 min-w-0">
						<div class="flex items-center gap-4 min-w-0 flex-1">
							<div class="h-14 w-14 rounded-2xl bg-slate-800 border border-slate-700 overflow-hidden grid place-items-center text-2xl font-bold text-slate-400 group-hover:border-violet-500/30 transition-colors shrink-0">
								{#if plinkk.pfp && !brokenImages[plinkk.id]}
									<img
										src="/public/uploads/{plinkk.pfp}"
										alt={plinkk.slug}
										class="h-full w-full object-cover"
										onerror={() => (brokenImages[plinkk.id] = true)}
									/>
								{:else}
									{plinkk.slug.substring(0, 1).toUpperCase()}
								{/if}
							</div>

							<div class="min-w-0 flex-1">
								<h3 class="font-bold text-white text-lg group-hover:text-violet-400 transition-colors truncate" title={plinkk.name || plinkk.slug}>
									{plinkk.name || plinkk.slug}
								</h3>
								<a
									href="https://plinkk.fr/{plinkk.slug}"
									target="_blank"
									rel="noopener noreferrer"
									class="text-sm text-slate-400 hover:text-violet-400 hover:underline inline-flex items-center gap-1 transition-colors max-w-full"
								>
									<span class="truncate">plinkk.fr/{plinkk.slug}</span>
									<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="shrink-0">
										<path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
										<polyline points="15 3 21 3 21 9" />
										<line x1="10" y1="14" x2="21" y2="3" />
									</svg>
								</a>
							</div>
						</div>

						<div class="relative shrink-0">
							<button
								type="button"
								aria-label="Actions pour {plinkk.slug}"
								onclick={(e) => {
									e.stopPropagation();
									openMenuId = openMenuId === plinkk.id ? null : plinkk.id;
								}}
								class="p-2 rounded-xl hover:bg-slate-800 text-slate-400 hover:text-white transition-colors"
							>
								<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
									<circle cx="12" cy="12" r="1" />
									<circle cx="12" cy="5" r="1" />
									<circle cx="12" cy="19" r="1" />
								</svg>
							</button>

							{#if openMenuId === plinkk.id}
								<div
									onclick={(e) => e.stopPropagation()}
									onkeydown={(e) => e.key === 'Escape' && (openMenuId = null)}
									role="menu"
									tabindex="-1"
									class="absolute right-0 top-full mt-2 w-48 bg-slate-900 border border-slate-800 rounded-xl shadow-xl z-20 overflow-hidden"
								>
									<a
										href="/edit?plinkkId={encodeURIComponent(plinkk.id)}"
										class="flex items-center gap-2 px-4 py-3 text-sm text-slate-300 hover:bg-slate-800 hover:text-white transition-colors"
									>
										<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
											<path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
											<path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
										</svg>
										Modifier
									</a>
									<a
										href="/stats?plinkkId={encodeURIComponent(plinkk.id)}"
										class="flex items-center gap-2 px-4 py-3 text-sm text-slate-300 hover:bg-slate-800 hover:text-white transition-colors"
									>
										<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
											<path d="M3 3v18h18" />
											<path d="M18 17V9" />
											<path d="M13 17V5" />
											<path d="M8 17v-3" />
										</svg>
										Statistiques
									</a>
									<button
										type="button"
										onclick={() => {
											openMenuId = null;
											exportTargetId = plinkk.id;
										}}
										class="w-full flex items-center gap-2 px-4 py-3 text-sm text-slate-300 hover:bg-slate-800 hover:text-white transition-colors text-left"
									>
										<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
											<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
											<polyline points="7 10 12 15 17 10" />
											<line x1="12" y1="15" x2="12" y2="3" />
										</svg>
										Exporter
									</button>
									<button
										type="button"
										onclick={() => {
											openMenuId = null;
											deleteTarget = { id: plinkk.id, slug: plinkk.slug };
										}}
										class="w-full flex items-center gap-2 px-4 py-3 text-sm text-rose-400 hover:bg-rose-500/10 hover:text-rose-300 transition-colors text-left"
									>
										<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
											<polyline points="3 6 5 6 21 6" />
											<path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
										</svg>
										Supprimer
									</button>
								</div>
							{/if}
						</div>
					</div>

					<div class="flex items-center justify-between gap-2 pt-4 border-t border-slate-800">
						<div class="flex items-center gap-2 text-xs text-slate-400 min-w-0">
							<span class="flex items-center gap-1 shrink-0">
								<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
									<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
									<circle cx="12" cy="12" r="3" />
								</svg>
								{plinkk.views || 0}
							</span>
							<span class="w-1 h-1 rounded-full bg-slate-700 shrink-0"></span>
							<span class="truncate">{new Date(plinkk.createdAt).toLocaleDateString('fr-FR')}</span>
						</div>
						<a
							href="/edit?plinkkId={encodeURIComponent(plinkk.id)}"
							class="px-4 py-2 text-sm font-medium rounded-xl bg-slate-800 hover:bg-slate-700 text-white border border-slate-700 transition-colors shrink-0"
						>
							Gérer
						</a>
					</div>
				</div>
			{/each}
		</div>
	{:else}
		<div class="bg-slate-900 border border-slate-800 rounded-3xl p-8 sm:p-12 text-center">
			<div class="w-20 h-20 bg-slate-800 rounded-full flex items-center justify-center mx-auto mb-6">
				<svg class="w-10 h-10 text-slate-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
					<path d="M12 5v14M5 12h14" />
				</svg>
			</div>
			<h3 class="text-xl font-bold text-white mb-2">Aucun Plinkk</h3>
			<p class="text-slate-400 mb-8 max-w-md mx-auto">
				Vous n'avez pas encore créé de page Plinkk. Commencez dès maintenant pour partager vos liens !
			</p>
			<button
				type="button"
				onclick={openCreateModal}
				class="px-6 py-3 text-sm font-medium rounded-xl bg-violet-600 hover:bg-violet-500 text-white shadow-lg shadow-violet-900/20 transition-all hover:scale-[1.02]"
			>
				Créer mon premier Plinkk
			</button>
		</div>
	{/if}
</div>

<!-- Create Modal -->
<Modal open={createOpen} title="Nouveau Plinkk" onclose={() => !creating && (createOpen = false)}>
	<form onsubmit={handleCreate} class="space-y-5">
		{#if createError}
			<div class="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-300 text-sm space-y-2">
				<p>{createError}</p>
				{#if showUpgradeHint}
					<a href="/premium" class="inline-block font-semibold text-violet-300 hover:text-violet-200 underline">
						Découvrir nos offres Premium →
					</a>
				{/if}
			</div>
		{/if}

		<div>
			<label for="new-plinkk-slug" class="block text-sm font-medium text-slate-300 mb-2">Identifiant (slug)</label>
			<div class="flex items-center rounded-xl bg-slate-950 border border-slate-800 focus-within:border-violet-500 transition-colors overflow-hidden">
				<span class="pl-4 pr-1 text-slate-500 text-sm select-none shrink-0">plinkk.fr/</span>
				<input
					id="new-plinkk-slug"
					type="text"
					bind:value={newSlug}
					required
					pattern="[a-zA-Z0-9-_]+"
					class="w-full pr-4 py-3 bg-transparent text-slate-200 outline-none text-sm"
					placeholder="mon-super-plinkk"
				/>
			</div>
			<p class="text-xs text-slate-500 mt-2">Lettres, chiffres, tirets et underscores uniquement.</p>
		</div>

		<div class="flex items-center justify-end gap-3 pt-2">
			<button
				type="button"
				disabled={creating}
				onclick={() => (createOpen = false)}
				class="px-4 py-2.5 text-sm font-medium rounded-xl bg-slate-800 hover:bg-slate-700 text-white border border-slate-700 transition-colors disabled:opacity-50"
			>
				Annuler
			</button>
			<button
				type="submit"
				disabled={creating}
				class="px-4 py-2.5 text-sm font-medium rounded-xl bg-violet-600 hover:bg-violet-500 text-white shadow-lg shadow-violet-900/20 transition-colors disabled:opacity-50"
			>
				{creating ? 'Création...' : 'Créer'}
			</button>
		</div>
	</form>
</Modal>

<!-- Delete Modal -->
<Modal
	open={deleteTarget !== null}
	title="Supprimer ce Plinkk ?"
	subtitle="Cette action est irréversible."
	onclose={() => !deleting && (deleteTarget = null)}
>
	<form onsubmit={handleDelete} class="space-y-5">
		<p class="text-slate-300 text-sm">
			Êtes-vous sûr de vouloir supprimer <span class="font-bold text-white">{deleteTarget?.slug}</span> ? Toutes les données associées seront perdues.
		</p>
		<div class="flex items-center justify-end gap-3">
			<button
				type="button"
				disabled={deleting}
				onclick={() => (deleteTarget = null)}
				class="px-4 py-2.5 text-sm font-medium rounded-xl bg-slate-800 hover:bg-slate-700 text-white border border-slate-700 transition-colors disabled:opacity-50"
			>
				Annuler
			</button>
			<button
				type="submit"
				disabled={deleting}
				class="px-4 py-2.5 text-sm font-medium rounded-xl bg-rose-600 hover:bg-rose-500 text-white shadow-lg shadow-rose-900/20 transition-colors disabled:opacity-50"
			>
				{deleting ? 'Suppression...' : 'Supprimer'}
			</button>
		</div>
	</form>
</Modal>

<!-- Export Modal -->
<Modal
	open={exportTargetId !== null}
	title="Exporter ce Plinkk"
	subtitle="Choisissez les éléments à inclure."
	onclose={() => !exporting && (exportTargetId = null)}
>
	<form onsubmit={handleExport} class="space-y-4">
		<div class="space-y-3">
			<label class="flex items-center gap-3 p-3 rounded-xl bg-slate-950 border border-slate-800 cursor-pointer hover:border-slate-700 transition-colors">
				<input type="checkbox" bind:checked={includeImages} class="w-5 h-5 rounded border-slate-700 bg-slate-800 text-violet-600" />
				<span class="text-sm font-medium text-slate-200">Inclure les images (profil, cover...)</span>
			</label>
			<label class="flex items-center gap-3 p-3 rounded-xl bg-slate-950 border border-slate-800 cursor-pointer hover:border-slate-700 transition-colors">
				<input type="checkbox" bind:checked={includeIcons} class="w-5 h-5 rounded border-slate-700 bg-slate-800 text-violet-600" />
				<span class="text-sm font-medium text-slate-200">Inclure les icônes (réseaux...)</span>
			</label>
			<label class="flex items-center gap-3 p-3 rounded-xl bg-slate-950 border border-slate-800 cursor-pointer hover:border-slate-700 transition-colors">
				<input type="checkbox" bind:checked={includeCanva} class="w-5 h-5 rounded border-slate-700 bg-slate-800 text-violet-600" />
				<span class="text-sm font-medium text-slate-200">Inclure l'animation Canva</span>
			</label>
		</div>

		<div class="flex items-center justify-end gap-3 pt-2">
			<button
				type="button"
				disabled={exporting}
				onclick={() => (exportTargetId = null)}
				class="px-4 py-2.5 text-sm font-medium rounded-xl bg-slate-800 hover:bg-slate-700 text-white border border-slate-700 transition-colors disabled:opacity-50"
			>
				Annuler
			</button>
			<button
				type="submit"
				disabled={exporting}
				class="px-4 py-2.5 text-sm font-medium rounded-xl bg-blue-600 hover:bg-blue-500 text-white shadow-lg shadow-blue-900/20 transition-colors flex items-center gap-2 disabled:opacity-50"
			>
				<span>{exporting ? 'Export...' : 'Télécharger'}</span>
				<svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
					<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
				</svg>
			</button>
		</div>
	</form>
</Modal>

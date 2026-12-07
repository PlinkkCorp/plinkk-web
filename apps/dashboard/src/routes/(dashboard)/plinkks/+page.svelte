<script lang="ts">
	import { goto, invalidateAll } from '$app/navigation';
	import { Button, Callout, ConfirmModal, EmptyState, InlineFeedback, Modal } from '@kotbo/ui';
	import PageHeader from '$lib/components/PageHeader.svelte';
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

	async function handleDelete() {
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

<div class="space-y-6 min-w-0">
	<PageHeader title="Mes Plinkks" subtitle="Gérez vos pages et créez-en de nouvelles.">
		{#snippet actions()}
			{#if limitReached}
				<Button href="/premium" variant="secondary" icon="lock">
					Limite atteinte ({maxPages})
				</Button>
			{:else}
				<Button variant="primary" icon="add" onclick={openCreateModal}>
					Créer un Plinkk
				</Button>
			{/if}
		{/snippet}
	</PageHeader>

	{#if limitReached}
		<Callout variant="info" title="Limite de pages atteinte">
			Vous avez atteint la limite de votre plan ({maxPages}). Passez à Premium pour en créer davantage.
			{#snippet actions()}
				<Button href="/premium" variant="primary" size="sm">Passer Premium</Button>
			{/snippet}
		</Callout>
	{/if}

	{#if plinkks.length > 0}
		<div class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
			{#each plinkks as plinkk (plinkk.id)}
				<div class="group relative bg-[#FFFFFF] dark:bg-[#16161A] border border-[#E4E4E7] dark:border-[#27272D] rounded-lg p-6 shadow-[0_1px_2px_rgba(17,17,19,0.04)] hover:border-[#D4D4D8] dark:hover:border-[#3F3F46] transition-colors duration-200 flex flex-col justify-between min-w-0">
					<div class="flex items-start justify-between gap-3 mb-6 min-w-0">
						<div class="flex items-center gap-4 min-w-0 flex-1">
							<div class="h-14 w-14 rounded-lg bg-[#F7F7F8] dark:bg-[#111114] border border-[#E4E4E7] dark:border-[#27272D] overflow-hidden grid place-items-center text-2xl font-semibold text-[#71717A] group-hover:border-[#D4D4D8] dark:group-hover:border-[#3F3F46] transition-colors shrink-0">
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
								<h3 class="font-semibold text-[#111113] dark:text-[#FAFAFA] text-lg group-hover:text-[#1D4ED8] dark:group-hover:text-[#60A5FA] transition-colors truncate" title={plinkk.name || plinkk.slug}>
									{plinkk.name || plinkk.slug}
								</h3>
								<a
									href="https://plinkk.fr/{plinkk.slug}"
									target="_blank"
									rel="noopener noreferrer"
									class="text-sm text-[#52525B] dark:text-[#A1A1AA] hover:text-[#1D4ED8] dark:hover:text-[#60A5FA] hover:underline inline-flex items-center gap-1 transition-colors max-w-full rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB] dark:focus-visible:outline-[#3B82F6]"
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
								class="p-2 rounded-md hover:bg-[#F1F1F4] dark:hover:bg-[#202026] text-[#71717A] hover:text-[#111113] dark:hover:text-[#FAFAFA] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB] dark:focus-visible:outline-[#3B82F6]"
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
									class="absolute right-0 top-full mt-2 w-48 bg-[#FFFFFF] dark:bg-[#16161A] border border-[#E4E4E7] dark:border-[#27272D] rounded-lg shadow-lg shadow-black/[0.08] dark:shadow-black/50 z-20 overflow-hidden"
								>
									<a
										href="/edit?plinkkId={encodeURIComponent(plinkk.id)}"
										class="flex items-center gap-2 px-4 py-3 text-sm text-[#52525B] dark:text-[#A1A1AA] hover:bg-[#F7F7F8] dark:hover:bg-[#202026] hover:text-[#111113] dark:hover:text-[#FAFAFA] transition-colors"
									>
										<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
											<path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
											<path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
										</svg>
										Modifier
									</a>
									<a
										href="/stats?plinkkId={encodeURIComponent(plinkk.id)}"
										class="flex items-center gap-2 px-4 py-3 text-sm text-[#52525B] dark:text-[#A1A1AA] hover:bg-[#F7F7F8] dark:hover:bg-[#202026] hover:text-[#111113] dark:hover:text-[#FAFAFA] transition-colors"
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
										class="w-full flex items-center gap-2 px-4 py-3 text-sm text-[#52525B] dark:text-[#A1A1AA] hover:bg-[#F7F7F8] dark:hover:bg-[#202026] hover:text-[#111113] dark:hover:text-[#FAFAFA] transition-colors text-left"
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
										class="w-full flex items-center gap-2 px-4 py-3 text-sm text-[#B91C1C] dark:text-[#F87171] hover:bg-[#FEF2F2] dark:hover:bg-[#EF4444]/[0.12] transition-colors text-left"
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

					<div class="flex flex-wrap items-center justify-between gap-2 pt-4 border-t border-[#ECECEF] dark:border-[#1F1F24]">
						<div class="flex items-center gap-2 text-xs text-[#71717A] min-w-0">
							<span class="flex items-center gap-1 shrink-0 tabular-nums">
								<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
									<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
									<circle cx="12" cy="12" r="3" />
								</svg>
								{plinkk.views || 0}
							</span>
							<span class="w-1 h-1 rounded-full bg-[#D4D4D8] dark:bg-[#3F3F46] shrink-0"></span>
							<span class="truncate tabular-nums">{new Date(plinkk.createdAt).toLocaleDateString('fr-FR')}</span>
						</div>
						<Button
							href="/edit?plinkkId={encodeURIComponent(plinkk.id)}"
							variant="secondary"
							size="sm"
						>
							Gérer
						</Button>
					</div>
				</div>
			{/each}
		</div>
	{:else}
		<EmptyState
			icon="add"
			title="Aucun Plinkk"
			description="Vous n'avez pas encore de page Plinkk. Créez-en une pour partager vos liens."
			actionLabel="Créer mon premier Plinkk"
			actionIcon="add"
			onAction={openCreateModal}
		/>
	{/if}
</div>

<!-- Create Modal -->
<Modal bind:open={createOpen} title="Nouveau Plinkk" onClose={() => !creating && (createOpen = false)}>
	<form onsubmit={handleCreate} class="space-y-5">
		{#if createError}
			<div class="space-y-2">
				<InlineFeedback error={createError} />
				{#if showUpgradeHint}
					<a href="/premium" class="inline-block text-sm font-semibold text-[#1D4ED8] dark:text-[#60A5FA] hover:text-[#1E40AF] dark:hover:text-[#93C5FD] underline underline-offset-2">
						Découvrir nos offres Premium →
					</a>
				{/if}
			</div>
		{/if}

		<div>
			<label for="new-plinkk-slug" class="block text-sm font-medium text-[#52525B] dark:text-[#A1A1AA] mb-2">Identifiant (slug)</label>
			<div class="flex items-center rounded-md bg-[#FFFFFF] dark:bg-[#111114] border border-[#D4D4D8] dark:border-[#3F3F46] focus-within:border-[#2563EB] dark:focus-within:border-[#3B82F6] focus-within:ring-2 focus-within:ring-[#2563EB]/15 dark:focus-within:ring-[#3B82F6]/20 transition-colors overflow-hidden">
				<span class="pl-4 pr-1 text-[#71717A] text-sm select-none shrink-0">plinkk.fr/</span>
				<input
					id="new-plinkk-slug"
					type="text"
					bind:value={newSlug}
					required
					pattern="[a-zA-Z0-9-_]+"
					class="w-full min-w-0 pr-4 py-3 bg-transparent text-[#111113] dark:text-[#FAFAFA] placeholder-[#71717A] outline-none text-sm"
					placeholder="mon-super-plinkk"
				/>
			</div>
			<p class="text-xs text-[#71717A] mt-2">Lettres, chiffres, tirets et underscores uniquement.</p>
		</div>

		<div class="flex items-center justify-end gap-3 pt-2">
			<Button variant="secondary" disabled={creating} onclick={() => (createOpen = false)}>
				Annuler
			</Button>
			<Button type="submit" variant="primary" loading={creating} disabled={creating}>
				{creating ? 'Création...' : 'Créer'}
			</Button>
		</div>
	</form>
</Modal>

<!-- Delete Modal -->
<ConfirmModal
	open={deleteTarget !== null}
	title="Supprimer ce Plinkk ?"
	description="Êtes-vous sûr de vouloir supprimer « {deleteTarget?.slug ?? ''} » ? Toutes les données associées seront perdues."
	variant="danger"
	confirmLabel="Supprimer"
	cancelLabel="Annuler"
	loading={deleting}
	onConfirm={handleDelete}
	onCancel={() => !deleting && (deleteTarget = null)}
/>

<!-- Export Modal -->
<Modal
	open={exportTargetId !== null}
	title="Exporter ce Plinkk"
	subtitle="Choisissez les éléments à inclure."
	onClose={() => !exporting && (exportTargetId = null)}
>
	<form onsubmit={handleExport} class="space-y-4">
		<div class="space-y-3">
			<label class="flex items-center gap-3 p-3 rounded-md bg-[#F7F7F8] dark:bg-[#111114] border border-[#E4E4E7] dark:border-[#27272D] cursor-pointer hover:border-[#D4D4D8] dark:hover:border-[#3F3F46] transition-colors">
				<input type="checkbox" bind:checked={includeImages} class="w-4 h-4 rounded border-[#D4D4D8] dark:border-[#3F3F46] bg-[#FFFFFF] dark:bg-[#16161A] accent-[#2563EB] dark:accent-[#3B82F6]" />
				<span class="text-sm font-medium text-[#111113] dark:text-[#FAFAFA]">Inclure les images (profil, cover...)</span>
			</label>
			<label class="flex items-center gap-3 p-3 rounded-md bg-[#F7F7F8] dark:bg-[#111114] border border-[#E4E4E7] dark:border-[#27272D] cursor-pointer hover:border-[#D4D4D8] dark:hover:border-[#3F3F46] transition-colors">
				<input type="checkbox" bind:checked={includeIcons} class="w-4 h-4 rounded border-[#D4D4D8] dark:border-[#3F3F46] bg-[#FFFFFF] dark:bg-[#16161A] accent-[#2563EB] dark:accent-[#3B82F6]" />
				<span class="text-sm font-medium text-[#111113] dark:text-[#FAFAFA]">Inclure les icônes (réseaux...)</span>
			</label>
			<label class="flex items-center gap-3 p-3 rounded-md bg-[#F7F7F8] dark:bg-[#111114] border border-[#E4E4E7] dark:border-[#27272D] cursor-pointer hover:border-[#D4D4D8] dark:hover:border-[#3F3F46] transition-colors">
				<input type="checkbox" bind:checked={includeCanva} class="w-4 h-4 rounded border-[#D4D4D8] dark:border-[#3F3F46] bg-[#FFFFFF] dark:bg-[#16161A] accent-[#2563EB] dark:accent-[#3B82F6]" />
				<span class="text-sm font-medium text-[#111113] dark:text-[#FAFAFA]">Inclure l'animation Canva</span>
			</label>
		</div>

		<div class="flex items-center justify-end gap-3 pt-2">
			<Button variant="secondary" disabled={exporting} onclick={() => (exportTargetId = null)}>
				Annuler
			</Button>
			<Button type="submit" variant="primary" icon="cloud_download" loading={exporting} disabled={exporting}>
				{exporting ? 'Export...' : 'Télécharger'}
			</Button>
		</div>
	</form>
</Modal>

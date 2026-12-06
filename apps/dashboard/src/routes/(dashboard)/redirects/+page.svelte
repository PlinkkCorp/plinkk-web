<script lang="ts">
	import { invalidateAll } from '$app/navigation';
	import PageHeader from '$lib/components/PageHeader.svelte';
	import StatCard from '$lib/components/StatCard.svelte';
	import Modal from '$lib/components/Modal.svelte';
	import { toast } from '$lib/stores/toast.svelte';

	let { data } = $props();

	type RedirectItem = (typeof data.redirects)[number];

	let formModalOpen = $state(false);
	let editId = $state<string | null>(null);
	let slug = $state('');
	let targetUrl = $state('');
	let title = $state('');
	let expiresAt = $state('');
	let isActive = $state(true);
	let saving = $state(false);

	let deleteTarget = $state<{ id: string; slug: string } | null>(null);
	let deleting = $state(false);

	const activeCount = $derived(data.redirects.filter((r) => r.isActive).length);
	const limitReached = $derived(data.redirectCount >= data.maxRedirects);

	function openCreate() {
		editId = null;
		slug = '';
		targetUrl = '';
		title = '';
		expiresAt = '';
		isActive = true;
		formModalOpen = true;
	}

	function openEdit(r: RedirectItem) {
		editId = r.id;
		slug = r.slug;
		targetUrl = r.targetUrl;
		title = r.title || '';
		expiresAt = r.expiresAt ? r.expiresAt.split('T')[0] : '';
		isActive = r.isActive;
		formModalOpen = true;
	}

	function copyLink(rSlug: string) {
		navigator.clipboard?.writeText(`${data.frontendUrl}/r/${rSlug}`);
		toast.show('Lien copié !', 'success');
	}

	async function handleSubmit(e: SubmitEvent) {
		e.preventDefault();
		if (saving) return;
		saving = true;
		try {
			const url = editId
				? `/api/me/redirects/${encodeURIComponent(editId)}`
				: '/api/me/redirects';
			const method = editId ? 'PATCH' : 'POST';
			const res = await fetch(url, {
				method,
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					slug: slug.trim(),
					targetUrl: targetUrl.trim(),
					title: title.trim() || undefined,
					isActive,
					expiresAt: expiresAt || undefined
				})
			});
			const result = await res.json().catch(() => ({}));
			if (!res.ok) {
				toast.show(result.message || result.error || 'Une erreur est survenue', 'error');
				return;
			}
			toast.show(editId ? 'Redirection mise à jour' : 'Redirection créée', 'success');
			formModalOpen = false;
			await invalidateAll();
		} catch {
			toast.show('Erreur de connexion au serveur', 'error');
		} finally {
			saving = false;
		}
	}

	async function toggleStatus(id: string, nextActive: boolean) {
		try {
			const res = await fetch(`/api/me/redirects/${encodeURIComponent(id)}`, {
				method: 'PATCH',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ isActive: nextActive })
			});
			if (!res.ok) {
				const result = await res.json().catch(() => ({}));
				throw new Error(result.error || 'Erreur');
			}
			await invalidateAll();
		} catch (err) {
			toast.show(err instanceof Error ? err.message : 'Erreur lors de la mise à jour', 'error');
			await invalidateAll();
		}
	}

	async function confirmDelete() {
		if (!deleteTarget || deleting) return;
		deleting = true;
		try {
			const res = await fetch(`/api/me/redirects/${encodeURIComponent(deleteTarget.id)}`, {
				method: 'DELETE'
			});
			if (!res.ok) {
				const result = await res.json().catch(() => ({}));
				throw new Error(result.error || 'Une erreur est survenue');
			}
			toast.show('Redirection supprimée', 'success');
			deleteTarget = null;
			await invalidateAll();
		} catch (err) {
			toast.show(err instanceof Error ? err.message : 'Erreur', 'error');
		} finally {
			deleting = false;
		}
	}

	function isExpired(iso: string | null) {
		return Boolean(iso && new Date(iso).getTime() < Date.now());
	}
</script>

<svelte:head>
	<title>Mes Redirections — Plinkk</title>
</svelte:head>

<div class="space-y-8">
	<PageHeader
		title="Mes Redirections"
		subtitle="Créez des liens courts personnalisés vers vos ressources."
	>
		{#snippet actions()}
			{#if limitReached}
				<a
					href="/premium"
					class="flex items-center gap-2 px-5 py-2.5 bg-slate-800 border border-slate-700 text-slate-300 font-semibold text-sm rounded-xl hover:text-white transition-colors"
				>
					Limite atteinte ({data.maxRedirects})
				</a>
			{:else}
				<button
					type="button"
					onclick={openCreate}
					class="flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white font-semibold text-sm rounded-xl hover:shadow-lg hover:shadow-violet-500/25 transition-all"
				>
					Nouvelle Redirection
				</button>
			{/if}
		{/snippet}
	</PageHeader>

	{#if limitReached}
		<div
			class="bg-gradient-to-r from-violet-900/40 to-fuchsia-900/40 border border-violet-500/30 rounded-2xl p-5 flex flex-col md:flex-row items-start md:items-center justify-between gap-4"
		>
			<div>
				<h3 class="font-bold text-white text-base sm:text-lg">Débloquez plus de redirections</h3>
				<p class="text-slate-300 text-sm">
					Vous avez atteint la limite de votre plan actuel. Passez Premium pour en créer davantage !
				</p>
			</div>
			<a
				href="/premium"
				class="px-5 py-2.5 bg-white text-violet-900 font-bold text-sm rounded-xl hover:bg-slate-200 transition-colors whitespace-nowrap"
			>
				Passer Premium
			</a>
		</div>
	{/if}

	<div class="grid grid-cols-1 md:grid-cols-3 gap-4">
		<StatCard
			label="Redirections créées"
			value="{data.redirectCount} / {data.maxRedirects}"
			iconBg="bg-violet-500/10"
			iconColor="text-violet-400"
		/>
		<StatCard
			label="Clics totaux"
			value={data.totalClicks}
			iconBg="bg-emerald-500/10"
			iconColor="text-emerald-400"
		/>
		<StatCard
			label="Redirections actives"
			value={activeCount}
			iconBg="bg-amber-500/10"
			iconColor="text-amber-400"
		/>
	</div>

	<div class="bg-slate-900 border border-slate-800 rounded-3xl overflow-hidden">
		<div class="p-5 sm:p-6 border-b border-slate-800">
			<h2 class="font-bold text-white text-lg sm:text-xl">Vos Redirections</h2>
		</div>

		{#if data.redirects.length === 0}
			<div class="p-12 text-center">
				<h3 class="text-lg font-semibold text-white mb-2">Aucune redirection</h3>
				<p class="text-slate-400 text-sm mb-6">
					Créez votre première redirection pour partager des liens courts.
				</p>
				<button
					type="button"
					onclick={openCreate}
					class="inline-flex items-center gap-2 px-5 py-2.5 bg-violet-600 text-white font-medium text-sm rounded-xl hover:bg-violet-500 transition-colors"
				>
					Créer une redirection
				</button>
			</div>
		{:else}
			<!-- Mobile Cards -->
			<div class="divide-y divide-slate-800 md:hidden">
				{#each data.redirects as r (r.id)}
					{@const expired = isExpired(r.expiresAt)}
					<div class="p-4 space-y-3">
						<div class="flex items-start justify-between gap-2">
							<div class="min-w-0">
								<div class="flex items-center gap-2">
									<code class="px-2 py-1 bg-violet-500/10 text-violet-400 rounded-lg text-xs font-mono">
										/r/{r.slug}
									</code>
									<button
										type="button"
										onclick={() => copyLink(r.slug)}
										class="text-xs text-slate-400 hover:text-white"
									>
										Copier
									</button>
								</div>
								{#if r.title}
									<p class="text-sm text-white font-medium mt-1 truncate">{r.title}</p>
								{/if}
								<p class="text-xs text-slate-400 truncate mt-0.5">{r.targetUrl}</p>
							</div>
							<span class="text-sm font-bold text-white shrink-0">{r.clicks} clics</span>
						</div>

						<div class="flex items-center justify-between gap-2 pt-1">
							{#if expired}
								<span class="px-2 py-0.5 rounded-full bg-rose-500/10 text-rose-400 text-xs border border-rose-500/20">
									Expiré
								</span>
							{:else}
								<label class="inline-flex items-center gap-2 cursor-pointer text-xs text-slate-300">
									<input
										type="checkbox"
										checked={r.isActive}
										onchange={(e) => toggleStatus(r.id, e.currentTarget.checked)}
										class="accent-violet-600"
									/>
									{r.isActive ? 'Actif' : 'Inactif'}
								</label>
							{/if}

							<div class="flex items-center gap-2">
								<a href="/redirects/{r.id}/stats" class="text-xs text-slate-300 hover:text-white px-2 py-1 rounded bg-slate-800">
									Stats
								</a>
								<button type="button" onclick={() => openEdit(r)} class="text-xs text-violet-400 hover:text-violet-300 px-2 py-1 rounded bg-slate-800">
									Éditer
								</button>
								<button
									type="button"
									onclick={() => (deleteTarget = { id: r.id, slug: r.slug })}
									class="text-xs text-rose-400 hover:text-rose-300 px-2 py-1 rounded bg-slate-800"
								>
									Suppr
								</button>
							</div>
						</div>
					</div>
				{/each}
			</div>

			<!-- Desktop Table -->
			<div class="hidden md:block overflow-x-auto">
				<table class="w-full text-left border-collapse">
					<thead>
						<tr class="border-b border-slate-800 text-xs uppercase text-slate-500 bg-slate-950/50">
							<th class="p-4 font-medium">Slug / Titre</th>
							<th class="p-4 font-medium">URL cible</th>
							<th class="p-4 font-medium text-center">Clics</th>
							<th class="p-4 font-medium text-center">Statut</th>
							<th class="p-4 font-medium text-right">Actions</th>
						</tr>
					</thead>
					<tbody class="divide-y divide-slate-800">
						{#each data.redirects as r (r.id)}
							{@const expired = isExpired(r.expiresAt)}
							<tr class="hover:bg-slate-800/30 transition-colors">
								<td class="p-4">
									<div class="flex flex-col gap-1">
										<div class="flex items-center gap-2">
											<code class="px-2 py-1 bg-violet-500/10 text-violet-400 rounded-lg text-sm font-mono">
												/r/{r.slug}
											</code>
											<button
												type="button"
												onclick={() => copyLink(r.slug)}
												class="p-1 text-slate-500 hover:text-white transition-colors"
												title="Copier le lien"
											>
												<svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
													<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2v-1M8 5a2 2 0 002 2h2a2 2 0 002-2M8 5a2 2 0 012-2h2a2 2 0 012 2m0 0h2a2 2 0 012 2v3m2 4H10m0 0l3-3m-3 3l3 3" />
												</svg>
											</button>
										</div>
										{#if r.title}
											<span class="text-sm text-slate-400">{r.title}</span>
										{/if}
									</div>
								</td>
								<td class="p-4">
									<a
										href={r.targetUrl}
										target="_blank"
										rel="noopener noreferrer"
										class="text-sm text-slate-300 hover:text-white transition-colors flex items-center gap-1 max-w-xs truncate"
									>
										<span class="truncate">{r.targetUrl}</span>
									</a>
								</td>
								<td class="p-4 text-center">
									<span class="text-lg font-bold text-white">{r.clicks}</span>
								</td>
								<td class="p-4 text-center">
									{#if expired}
										<span class="px-2 py-1 rounded-full bg-rose-500/10 text-rose-400 text-xs border border-rose-500/20">
											Expiré
										</span>
									{:else}
										<label class="relative inline-flex items-center cursor-pointer">
											<input
												type="checkbox"
												checked={r.isActive}
												onchange={(e) => toggleStatus(r.id, e.currentTarget.checked)}
												class="sr-only peer"
											/>
											<div class="w-11 h-6 bg-slate-700 peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-violet-500 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-violet-600"></div>
											<span class="ml-2 text-xs font-medium text-slate-300">
												{r.isActive ? 'Actif' : 'Inactif'}
											</span>
										</label>
									{/if}
								</td>
								<td class="p-4">
									<div class="flex items-center justify-end gap-2">
										<a
											href="/redirects/{r.id}/stats"
											class="p-2 rounded-xl hover:bg-slate-700 text-slate-400 hover:text-white transition-colors"
											title="Statistiques"
										>
											<svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
												<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
											</svg>
										</a>
										<button
											type="button"
											onclick={() => openEdit(r)}
											class="p-2 rounded-xl hover:bg-violet-500/10 text-slate-400 hover:text-violet-400 transition-colors"
											title="Modifier"
										>
											<svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
												<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
											</svg>
										</button>
										<button
											type="button"
											onclick={() => (deleteTarget = { id: r.id, slug: r.slug })}
											class="p-2 rounded-xl hover:bg-rose-500/10 text-slate-400 hover:text-rose-400 transition-colors"
											title="Supprimer"
										>
											<svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
												<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
											</svg>
										</button>
									</div>
								</td>
							</tr>
						{/each}
					</tbody>
				</table>
			</div>
		{/if}
	</div>
</div>

<!-- Create/Edit Modal -->
<Modal
	open={formModalOpen}
	title={editId ? 'Modifier la Redirection' : 'Nouvelle Redirection'}
	maxWidth="max-w-lg"
	onclose={() => (formModalOpen = false)}
>
	<form onsubmit={handleSubmit} class="space-y-4">
		<div>
			<label for="r-slug" class="block text-sm font-medium text-slate-300 mb-1.5">
				Slug <span class="text-rose-400">*</span>
			</label>
			<div class="flex items-center">
				<span class="px-3 py-2.5 bg-slate-800 border border-slate-700 border-r-0 rounded-l-xl text-slate-400 text-sm">
					/r/
				</span>
				<input
					id="r-slug"
					type="text"
					bind:value={slug}
					required
					minlength={2}
					maxlength={50}
					pattern="[a-zA-Z0-9_-]+"
					placeholder="mon-lien"
					class="flex-1 min-w-0 px-4 py-2.5 bg-slate-800 border border-slate-700 rounded-r-xl text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-violet-500"
				/>
			</div>
			<p class="mt-1 text-xs text-slate-500">Lettres, chiffres, tirets et underscores uniquement</p>
		</div>

		<div>
			<label for="r-target" class="block text-sm font-medium text-slate-300 mb-1.5">
				URL cible <span class="text-rose-400">*</span>
			</label>
			<input
				id="r-target"
				type="url"
				bind:value={targetUrl}
				required
				placeholder="https://example.com/ma-page"
				class="w-full px-4 py-2.5 bg-slate-800 border border-slate-700 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-violet-500"
			/>
		</div>

		<div>
			<label for="r-title" class="block text-sm font-medium text-slate-300 mb-1.5">
				Titre (optionnel)
			</label>
			<input
				id="r-title"
				type="text"
				bind:value={title}
				maxlength={100}
				placeholder="Mon lien GitHub"
				class="w-full px-4 py-2.5 bg-slate-800 border border-slate-700 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-violet-500"
			/>
		</div>

		<div>
			<label for="r-expires" class="block text-sm font-medium text-slate-300 mb-1.5">
				Date d'expiration (optionnel)
			</label>
			<input
				id="r-expires"
				type="date"
				bind:value={expiresAt}
				class="w-full px-4 py-2.5 bg-slate-800 border border-slate-700 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-violet-500"
			/>
		</div>

		<label class="flex items-center gap-3 cursor-pointer">
			<input type="checkbox" bind:checked={isActive} class="w-4 h-4 accent-violet-600" />
			<span class="text-sm font-medium text-slate-300">Activer la redirection</span>
		</label>

		<div class="flex justify-end gap-3 pt-2">
			<button
				type="button"
				onclick={() => (formModalOpen = false)}
				class="px-4 py-2 text-sm font-medium text-slate-400 hover:text-white"
			>
				Annuler
			</button>
			<button
				type="submit"
				disabled={saving}
				class="px-5 py-2.5 bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white text-sm font-semibold rounded-xl disabled:opacity-50"
			>
				{saving ? 'Enregistrement...' : editId ? 'Enregistrer' : 'Créer'}
			</button>
		</div>
	</form>
</Modal>

<!-- Delete Modal -->
<Modal
	open={deleteTarget !== null}
	title="Supprimer la redirection"
	subtitle="Cette action est irréversible."
	onclose={() => (deleteTarget = null)}
>
	<p class="text-sm text-slate-300 mb-2">Êtes-vous sûr de vouloir supprimer la redirection :</p>
	<code class="px-2.5 py-1 bg-violet-500/10 text-violet-400 rounded-lg text-sm font-mono">
		/r/{deleteTarget?.slug}
	</code>
	{#snippet footer()}
		<button
			type="button"
			onclick={() => (deleteTarget = null)}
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

<script lang="ts">
	import { invalidateAll } from '$app/navigation';
	import PageHeader from '$lib/components/PageHeader.svelte';
	import Modal from '$lib/components/Modal.svelte';
	import { toast } from '$lib/stores/toast.svelte';

	let { data } = $props();

	type ThemeItem = (typeof data.myThemes)[number];

	let name = $state('');
	let description = $state('');
	let isPrivate = $state(false);
	let lightBg = $state('#f5f5f5');
	let lightButton = $state('#4f46e5');
	let lightHover = $state('#22c55e');
	let darkBg = $state('#0b1020');
	let darkButton = $state('#4f46e5');
	let darkHover = $state('#22c55e');

	let editId = $state<string | null>(null);
	let editStatus = $state<string | null>(null);
	let submitting = $state(false);
	let savingDraft = $state(false);
	let busyId = $state<string | null>(null);

	let confirmModal = $state<{
		open: boolean;
		title: string;
		message: string;
		actionLabel: string;
		onConfirm: () => Promise<void>;
	}>({
		open: false,
		title: '',
		message: '',
		actionLabel: 'Confirmer',
		onConfirm: async () => {}
	});

	const themes = $derived(data.myThemes);
	const drafts = $derived(themes.filter((t) => t.status === 'DRAFT'));
	const submitted = $derived(themes.filter((t) => t.status === 'SUBMITTED'));
	const approved = $derived(themes.filter((t) => t.status === 'APPROVED'));
	const archived = $derived(themes.filter((t) => t.status === 'ARCHIVED'));
	const rejected = $derived(themes.filter((t) => t.status === 'REJECTED'));

	function normColor(s: string, fallback = '#000000'): string {
		let val = String(s || '').trim();
		if (!val) return fallback;
		if (!val.startsWith('#')) val = '#' + val;
		if (/^#[0-9a-fA-F]{3}$/.test(val)) {
			val = '#' + val.slice(1).split('').map((c) => c + c).join('');
		}
		return /^#[0-9a-fA-F]{6}$/.test(val) ? val : fallback;
	}

	function luminance(hex: string): number {
		const h = normColor(hex).slice(1);
		const r = parseInt(h.slice(0, 2), 16) / 255;
		const g = parseInt(h.slice(2, 4), 16) / 255;
		const b = parseInt(h.slice(4, 6), 16) / 255;
		const a = [r, g, b].map((v) =>
			v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)
		);
		return 0.2126 * a[0] + 0.7152 * a[1] + 0.0722 * a[2];
	}

	function getContrast(bg: string): string {
		return luminance(bg) > 0.5 ? '#111827' : '#ffffff';
	}

	function buildSimplified() {
		return {
			light: {
				bg: normColor(lightBg, '#f5f5f5'),
				button: normColor(lightButton, '#4f46e5'),
				hover: normColor(lightHover, '#22c55e')
			},
			dark: {
				bg: normColor(darkBg, '#0b1020'),
				button: normColor(darkButton, '#4f46e5'),
				hover: normColor(darkHover, '#22c55e')
			}
		};
	}

	function extractPreviewColors(rawData: unknown) {
		const d = (rawData && typeof rawData === 'object' ? rawData : {}) as Record<string, any>;
		if (d.light) {
			return {
				bg: normColor(d.light.bg, '#111827'),
				button: normColor(d.light.button, '#4f46e5'),
				hover: normColor(d.light.hover, '#22c55e')
			};
		}
		if (d.background) {
			return {
				bg: normColor(d.background, '#111827'),
				button: normColor(d.buttonBackground, '#4f46e5'),
				hover: normColor(d.hoverColor, '#22c55e')
			};
		}
		return { bg: '#111827', button: '#4f46e5', hover: '#22c55e' };
	}

	function resetForm() {
		name = '';
		description = '';
		isPrivate = false;
		lightBg = '#f5f5f5';
		lightButton = '#4f46e5';
		lightHover = '#22c55e';
		darkBg = '#0b1020';
		darkButton = '#4f46e5';
		darkHover = '#22c55e';
		editId = null;
		editStatus = null;
	}

	function loadIntoEditor(theme: ThemeItem) {
		const d = (theme.data && typeof theme.data === 'object' ? theme.data : {}) as Record<string, any>;
		name = theme.name || '';
		description = theme.description || '';
		isPrivate = Boolean(theme.isPrivate);

		if (d.light) {
			lightBg = normColor(d.light.bg, '#f5f5f5');
			lightButton = normColor(d.light.button, '#4f46e5');
			lightHover = normColor(d.light.hover, '#22c55e');
		} else if (d.background) {
			lightBg = normColor(d.background, '#f5f5f5');
			lightButton = normColor(d.buttonBackground, '#4f46e5');
			lightHover = normColor(d.hoverColor, '#22c55e');
		}

		if (d.dark) {
			darkBg = normColor(d.dark.bg, '#0b1020');
			darkButton = normColor(d.dark.button, '#4f46e5');
			darkHover = normColor(d.dark.hover, '#22c55e');
		} else if (d.opposite) {
			darkBg = normColor(d.opposite.background, '#0b1020');
			darkButton = normColor(d.opposite.buttonBackground, '#4f46e5');
			darkHover = normColor(d.opposite.hoverColor, '#22c55e');
		}

		editId = theme.id;
		editStatus = theme.status;
		toast.show(
			theme.status === 'APPROVED'
				? 'Édition d’un thème validé. Cliquez sur "Proposer une MAJ" pour envoyer la mise à jour.'
				: 'Thème chargé dans l’éditeur.',
			'info'
		);
		if (typeof window !== 'undefined') {
			window.scrollTo({ top: 0, behavior: 'smooth' });
		}
	}

	async function saveOrUpdateTheme() {
		const url =
			editId && editStatus !== 'APPROVED'
				? `/api/me/themes/${encodeURIComponent(editId)}`
				: '/api/me/themes';
		const method = editId && editStatus !== 'APPROVED' ? 'PATCH' : 'POST';
		const res = await fetch(url, {
			method,
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({
				name: name.trim(),
				description: description.trim(),
				data: buildSimplified(),
				isPrivate
			})
		});
		const j = await res.json().catch(() => ({}));
		if (!res.ok) throw new Error(j.error || `HTTP ${res.status}`);
		return j;
	}

	async function handleCreateAndSubmit(e: SubmitEvent) {
		e.preventDefault();
		if (!name.trim()) {
			toast.show('Le nom du thème est requis', 'error');
			return;
		}
		submitting = true;
		try {
			if (editId && editStatus === 'APPROVED') {
				const res = await fetch(`/api/me/themes/${encodeURIComponent(editId)}/update`, {
					method: 'POST',
					headers: { 'Content-Type': 'application/json' },
					body: JSON.stringify({
						data: buildSimplified(),
						message: 'Mise à jour proposée'
					})
				});
				const j = await res.json().catch(() => ({}));
				if (!res.ok) throw new Error(j.error || `HTTP ${res.status}`);
				toast.show('Mise à jour proposée pour validation ✓', 'success');
			} else {
				const created = await saveOrUpdateTheme();
				if (!isPrivate) {
					const subRes = await fetch(`/api/me/themes/${encodeURIComponent(created.id)}/submit`, {
						method: 'POST'
					});
					const subJson = await subRes.json().catch(() => ({}));
					if (!subRes.ok) throw new Error(subJson.error || `HTTP ${subRes.status}`);
					toast.show('Thème créé et soumis pour validation ✓', 'success');
				} else {
					toast.show('Thème privé enregistré ✓', 'success');
				}
			}
			resetForm();
			await invalidateAll();
		} catch (err) {
			toast.show(err instanceof Error ? err.message : 'Erreur', 'error');
		} finally {
			submitting = false;
		}
	}

	async function handleSaveDraft() {
		if (!name.trim()) {
			toast.show('Le nom du thème est requis', 'error');
			return;
		}
		savingDraft = true;
		try {
			const created = await saveOrUpdateTheme();
			editId = created.id;
			editStatus = 'DRAFT';
			toast.show('Brouillon enregistré ✓', 'success');
			await invalidateAll();
		} catch (err) {
			toast.show(err instanceof Error ? err.message : 'Erreur', 'error');
		} finally {
			savingDraft = false;
		}
	}

	async function handleUsePrivate() {
		if (!editId) {
			toast.show("Enregistrez d'abord un brouillon", 'warning');
			return;
		}
		if (!isPrivate) {
			toast.show('Cochez "Thème privé" pour l’utiliser en privé', 'warning');
			return;
		}
		try {
			const res = await fetch('/api/me/themes/select', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ themeId: editId })
			});
			const j = await res.json().catch(() => ({}));
			if (!res.ok) throw new Error(j.error || `HTTP ${res.status}`);
			toast.show('Thème privé sélectionné pour votre profil ✓', 'success');
			await invalidateAll();
		} catch (err) {
			toast.show(err instanceof Error ? err.message : 'Erreur', 'error');
		}
	}

	async function handleSubmitTheme(id: string) {
		busyId = id;
		try {
			const res = await fetch(`/api/me/themes/${encodeURIComponent(id)}/submit`, {
				method: 'POST'
			});
			const j = await res.json().catch(() => ({}));
			if (!res.ok) throw new Error(j.error || `HTTP ${res.status}`);
			toast.show('Soumis pour validation ✓', 'success');
			await invalidateAll();
		} catch (err) {
			toast.show(err instanceof Error ? err.message : 'Erreur de soumission', 'error');
		} finally {
			busyId = null;
		}
	}

	function askDelete(id: string) {
		confirmModal = {
			open: true,
			title: 'Supprimer ce thème',
			message: 'Êtes-vous sûr de vouloir supprimer ce thème ? Cette action est irréversible.',
			actionLabel: 'Supprimer',
			onConfirm: async () => {
				busyId = id;
				try {
					const res = await fetch(`/api/me/themes/${encodeURIComponent(id)}`, {
						method: 'DELETE'
					});
					if (!res.ok) throw new Error(`HTTP ${res.status}`);
					toast.show('Thème supprimé', 'success');
					if (editId === id) resetForm();
					await invalidateAll();
				} catch {
					toast.show('Suppression impossible', 'error');
				} finally {
					busyId = null;
					confirmModal.open = false;
				}
			}
		};
	}

	function askArchive(id: string) {
		confirmModal = {
			open: true,
			title: 'Archiver ce thème',
			message: 'Archiver ce thème ? Il ne sera plus visible dans la liste des thèmes.',
			actionLabel: 'Archiver',
			onConfirm: async () => {
				busyId = id;
				try {
					const res = await fetch(`/api/me/themes/${encodeURIComponent(id)}/archive`, {
						method: 'POST'
					});
					if (!res.ok) throw new Error(`HTTP ${res.status}`);
					toast.show('Thème archivé', 'success');
					await invalidateAll();
				} catch {
					toast.show("Impossible d'archiver", 'error');
				} finally {
					busyId = null;
					confirmModal.open = false;
				}
			}
		};
	}

	function formatDate(iso: string) {
		return new Date(iso).toLocaleString('fr-FR', { dateStyle: 'medium', timeStyle: 'short' });
	}
</script>

<svelte:head>
	<title>Mes thèmes — Plinkk</title>
</svelte:head>

<div class="space-y-6 sm:space-y-8">
	<PageHeader title="Mes thèmes" subtitle="Créez et gérez vos thèmes personnalisés">
		{#snippet actions()}
			<span
				class="px-3.5 py-1.5 rounded-full bg-indigo-500/10 text-indigo-300 border border-indigo-500/20 text-xs font-semibold"
			>
				{themes.length} {themes.length > 1 ? 'thèmes' : 'thème'}
			</span>
		{/snippet}
	</PageHeader>

	<!-- Editor + Live Preview -->
	<section class="grid grid-cols-1 xl:grid-cols-12 gap-6">
		<div class="xl:col-span-7 bg-slate-900/70 border border-slate-800 rounded-3xl p-5 sm:p-6">
			<div class="flex items-center justify-between gap-3 mb-5">
				<div class="flex items-center gap-3">
					<div
						class="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center shrink-0"
					>
						<svg class="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
							<path
								stroke-linecap="round"
								stroke-linejoin="round"
								stroke-width="2"
								d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4"
							/>
						</svg>
					</div>
					<div>
						<h2 class="font-semibold text-white">Éditeur de thème</h2>
						<p class="text-xs text-slate-400">
							{editId ? 'Modification en cours' : 'Personnalisez les couleurs'}
						</p>
					</div>
				</div>
				{#if editId}
					<button
						type="button"
						onclick={resetForm}
						class="text-xs text-slate-400 hover:text-white underline"
					>
						Nouveau thème
					</button>
				{/if}
			</div>

			<form onsubmit={handleCreateAndSubmit} class="space-y-4">
				<div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
					<div>
						<label for="theme-name" class="block text-xs font-medium text-slate-300 mb-1.5">
							Nom du thème *
						</label>
						<input
							id="theme-name"
							type="text"
							bind:value={name}
							placeholder="Ex: Ocean Blue"
							required
							class="w-full px-3.5 py-2.5 bg-slate-950/70 border border-slate-800 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500"
						/>
					</div>
					<div>
						<label for="theme-desc" class="block text-xs font-medium text-slate-300 mb-1.5">
							Description
						</label>
						<input
							id="theme-desc"
							type="text"
							bind:value={description}
							placeholder="Courte description..."
							class="w-full px-3.5 py-2.5 bg-slate-950/70 border border-slate-800 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500"
						/>
					</div>
				</div>

				<label
					class="flex items-center gap-3 p-3.5 rounded-xl bg-slate-800/30 border border-slate-700/50 cursor-pointer hover:bg-slate-800/50 transition-colors"
				>
					<input
						type="checkbox"
						bind:checked={isPrivate}
						class="w-4 h-4 rounded border-slate-600 text-indigo-500 focus:ring-indigo-500/30"
					/>
					<div class="flex-1">
						<span class="text-sm font-medium text-white">Thème privé</span>
						<p class="text-xs text-slate-400">Utilisable uniquement sur votre profil</p>
					</div>
					<svg class="w-4 h-4 text-amber-500 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
						<path
							stroke-linecap="round"
							stroke-linejoin="round"
							stroke-width="2"
							d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
						/>
					</svg>
				</label>

				<div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
					<!-- Light mode -->
					<div class="rounded-xl border border-slate-700/50 overflow-hidden">
						<div
							class="px-3 py-2 bg-gradient-to-r from-amber-500/10 to-yellow-500/10 border-b border-slate-700/50 flex items-center gap-2"
						>
							<span class="text-xs font-medium text-amber-200">☀️ Mode clair</span>
						</div>
						<div class="p-3 space-y-2.5 bg-slate-900/40">
							<div>
								<label for="light-bg" class="block text-[11px] text-slate-400 mb-1">Arrière-plan</label>
								<div class="flex items-center gap-2">
									<input
										id="light-bg"
										type="color"
										bind:value={lightBg}
										class="w-8 h-8 rounded-lg bg-transparent border-0 cursor-pointer shrink-0"
									/>
									<input
										type="text"
										bind:value={lightBg}
										class="flex-1 min-w-0 px-2.5 py-1.5 bg-slate-950/60 border border-slate-800 rounded-lg text-xs text-white font-mono"
									/>
								</div>
							</div>
							<div>
								<label for="light-btn" class="block text-[11px] text-slate-400 mb-1">Boutons</label>
								<div class="flex items-center gap-2">
									<input
										id="light-btn"
										type="color"
										bind:value={lightButton}
										class="w-8 h-8 rounded-lg bg-transparent border-0 cursor-pointer shrink-0"
									/>
									<input
										type="text"
										bind:value={lightButton}
										class="flex-1 min-w-0 px-2.5 py-1.5 bg-slate-950/60 border border-slate-800 rounded-lg text-xs text-white font-mono"
									/>
								</div>
							</div>
							<div>
								<label for="light-hover" class="block text-[11px] text-slate-400 mb-1">Survol</label>
								<div class="flex items-center gap-2">
									<input
										id="light-hover"
										type="color"
										bind:value={lightHover}
										class="w-8 h-8 rounded-lg bg-transparent border-0 cursor-pointer shrink-0"
									/>
									<input
										type="text"
										bind:value={lightHover}
										class="flex-1 min-w-0 px-2.5 py-1.5 bg-slate-950/60 border border-slate-800 rounded-lg text-xs text-white font-mono"
									/>
								</div>
							</div>
						</div>
					</div>

					<!-- Dark mode -->
					<div class="rounded-xl border border-slate-700/50 overflow-hidden">
						<div
							class="px-3 py-2 bg-gradient-to-r from-indigo-500/10 to-purple-500/10 border-b border-slate-700/50 flex items-center gap-2"
						>
							<span class="text-xs font-medium text-indigo-200">🌙 Mode sombre</span>
						</div>
						<div class="p-3 space-y-2.5 bg-slate-900/40">
							<div>
								<label for="dark-bg" class="block text-[11px] text-slate-400 mb-1">Arrière-plan</label>
								<div class="flex items-center gap-2">
									<input
										id="dark-bg"
										type="color"
										bind:value={darkBg}
										class="w-8 h-8 rounded-lg bg-transparent border-0 cursor-pointer shrink-0"
									/>
									<input
										type="text"
										bind:value={darkBg}
										class="flex-1 min-w-0 px-2.5 py-1.5 bg-slate-950/60 border border-slate-800 rounded-lg text-xs text-white font-mono"
									/>
								</div>
							</div>
							<div>
								<label for="dark-btn" class="block text-[11px] text-slate-400 mb-1">Boutons</label>
								<div class="flex items-center gap-2">
									<input
										id="dark-btn"
										type="color"
										bind:value={darkButton}
										class="w-8 h-8 rounded-lg bg-transparent border-0 cursor-pointer shrink-0"
									/>
									<input
										type="text"
										bind:value={darkButton}
										class="flex-1 min-w-0 px-2.5 py-1.5 bg-slate-950/60 border border-slate-800 rounded-lg text-xs text-white font-mono"
									/>
								</div>
							</div>
							<div>
								<label for="dark-hover" class="block text-[11px] text-slate-400 mb-1">Survol</label>
								<div class="flex items-center gap-2">
									<input
										id="dark-hover"
										type="color"
										bind:value={darkHover}
										class="w-8 h-8 rounded-lg bg-transparent border-0 cursor-pointer shrink-0"
									/>
									<input
										type="text"
										bind:value={darkHover}
										class="flex-1 min-w-0 px-2.5 py-1.5 bg-slate-950/60 border border-slate-800 rounded-lg text-xs text-white font-mono"
									/>
								</div>
							</div>
						</div>
					</div>
				</div>

				<div class="flex flex-wrap items-center gap-2 pt-2">
					<button
						type="submit"
						disabled={submitting || savingDraft}
						class="px-4 py-2 rounded-xl text-xs font-semibold bg-indigo-600 hover:bg-indigo-500 text-white transition-all disabled:opacity-50"
					>
						{#if submitting}
							Envoi...
						{:else if editId && editStatus === 'APPROVED'}
							Proposer une MAJ
						{:else}
							Créer & Soumettre
						{/if}
					</button>
					<button
						type="button"
						onclick={handleSaveDraft}
						disabled={submitting || savingDraft}
						class="px-4 py-2 rounded-xl text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition-colors disabled:opacity-50"
					>
						{savingDraft ? 'Enregistrement...' : 'Brouillon'}
					</button>
					<button
						type="button"
						onclick={handleUsePrivate}
						class="px-4 py-2 rounded-xl text-xs font-semibold bg-amber-600 hover:bg-amber-500 text-white transition-colors"
					>
						Utiliser en privé
					</button>
					<button
						type="button"
						onclick={resetForm}
						class="px-4 py-2 rounded-xl text-xs font-semibold bg-slate-800/60 hover:bg-slate-800 text-slate-300 sm:ml-auto"
					>
						Reset
					</button>
				</div>
			</form>
		</div>

		<!-- Live Phone Previews -->
		<aside class="xl:col-span-5 bg-slate-900/70 border border-slate-800 rounded-3xl p-5 sm:p-6">
			<div class="flex items-center gap-3 mb-5">
				<div
					class="w-9 h-9 rounded-xl bg-gradient-to-br from-pink-500 to-rose-600 flex items-center justify-center shrink-0"
				>
					<svg class="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
						<path
							stroke-linecap="round"
							stroke-linejoin="round"
							stroke-width="2"
							d="M12 18h.01M8 21h8a2 2 0 002-2V5a2 2 0 00-2-2H8a2 2 0 00-2 2v14a2 2 0 002 2z"
						/>
					</svg>
				</div>
				<div>
					<h2 class="font-semibold text-white">Aperçu en direct</h2>
					<p class="text-xs text-slate-400">Light & Dark côte à côte</p>
				</div>
			</div>

			<div class="flex items-start justify-center gap-4 flex-wrap">
				<!-- Light Phone -->
				<div class="flex flex-col items-center">
					<span
						class="text-[10px] font-semibold uppercase tracking-wider px-2.5 py-1 rounded-lg bg-amber-500/20 text-amber-300 mb-2"
					>
						Light
					</span>
					<div class="preview-phone">
						<div
							class="preview-phone-inner"
							style="background: {normColor(lightBg, '#f5f5f5')}; color: {getContrast(lightBg)};"
						>
							<div class="preview-avatar"></div>
							<div class="text-[11px] font-semibold opacity-90">@username</div>
							<div class="text-[8px] opacity-60 text-center">Ma bio</div>
							<div
								class="preview-btn"
								style="background: {normColor(lightButton, '#4f46e5')}; color: {getContrast(lightButton)};"
							>
								Mon lien
							</div>
							<div
								class="preview-btn"
								style="background: {normColor(lightHover, '#22c55e')}; color: {getContrast(lightHover)};"
							>
								Survol
							</div>
						</div>
					</div>
				</div>

				<!-- Dark Phone -->
				<div class="flex flex-col items-center">
					<span
						class="text-[10px] font-semibold uppercase tracking-wider px-2.5 py-1 rounded-lg bg-indigo-500/20 text-indigo-300 mb-2"
					>
						Dark
					</span>
					<div class="preview-phone">
						<div
							class="preview-phone-inner"
							style="background: {normColor(darkBg, '#0b1020')}; color: {getContrast(darkBg)};"
						>
							<div class="preview-avatar"></div>
							<div class="text-[11px] font-semibold opacity-90">@username</div>
							<div class="text-[8px] opacity-60 text-center">Ma bio</div>
							<div
								class="preview-btn"
								style="background: {normColor(darkButton, '#4f46e5')}; color: {getContrast(darkButton)};"
							>
								Mon lien
							</div>
							<div
								class="preview-btn"
								style="background: {normColor(darkHover, '#22c55e')}; color: {getContrast(darkHover)};"
							>
								Survol
							</div>
						</div>
					</div>
				</div>
			</div>
		</aside>
	</section>

	<!-- Collection -->
	<section class="bg-slate-900/70 border border-slate-800 rounded-3xl p-5 sm:p-6">
		<div class="mb-6">
			<h2 class="font-semibold text-lg text-white">Ma collection</h2>
			<p class="text-xs text-slate-400">Tous vos thèmes organisés par statut</p>
		</div>

		{#if themes.length === 0}
			<div class="text-center py-12 border border-dashed border-slate-700/60 rounded-2xl">
				<h3 class="text-base font-medium text-slate-300 mb-1">Aucun thème créé</h3>
				<p class="text-sm text-slate-500">Commencez à créer votre premier thème personnalisé !</p>
			</div>
		{:else}
			<div class="space-y-8">
				{#each [
					{ title: 'Brouillons', items: drafts, dot: 'bg-slate-400', badge: 'Brouillon', badgeClass: 'bg-slate-700/50 text-slate-300 border-slate-600/40' },
					{ title: 'En attente de validation', items: submitted, dot: 'bg-amber-400', badge: 'En attente', badgeClass: 'bg-amber-500/15 text-amber-300 border-amber-500/30' },
					{ title: 'Validés', items: approved, dot: 'bg-emerald-400', badge: 'Validé', badgeClass: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30' },
					{ title: 'Rejetés', items: rejected, dot: 'bg-rose-400', badge: 'Rejeté', badgeClass: 'bg-rose-500/15 text-rose-300 border-rose-500/30' },
					{ title: 'Archivés', items: archived, dot: 'bg-slate-500', badge: 'Archivé', badgeClass: 'bg-slate-700/40 text-slate-400 border-slate-600/30' }
				] as group (group.title)}
					{#if group.items.length > 0}
						<div>
							<div class="flex items-center gap-2.5 mb-3">
								<span class="w-2 h-2 rounded-full {group.dot}"></span>
								<h3 class="text-sm font-semibold text-slate-200">{group.title}</h3>
								<span class="text-[10px] px-2 py-0.5 rounded-full bg-indigo-500/15 text-indigo-300">
									{group.items.length}
								</span>
							</div>

							<div class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
								{#each group.items as t (t.id)}
									{@const colors = extractPreviewColors(t.data)}
									<div class="rounded-2xl border border-slate-700/50 bg-slate-800/30 p-4 flex flex-col justify-between gap-4">
										<div class="flex items-start gap-4">
											<div
												class="w-16 h-16 rounded-xl border border-slate-700/50 overflow-hidden shrink-0 flex flex-col items-center justify-center gap-1.5 p-2 shadow-lg"
												style="background: {colors.bg};"
											>
												<div class="w-4 h-4 rounded-full bg-white/20 border border-white/10"></div>
												<div class="h-2.5 w-4/5 rounded" style="background: {colors.button};"></div>
												<div class="h-2 w-3/5 rounded" style="background: {colors.hover};"></div>
											</div>
											<div class="min-w-0 flex-1">
												<div class="flex items-center gap-2 flex-wrap">
													<strong class="truncate text-sm text-white">{t.name}</strong>
													<span class="text-[10px] px-2 py-0.5 rounded-full border font-medium uppercase {group.badgeClass}">
														{group.badge}
													</span>
													{#if t.pendingUpdate}
														<span class="text-[10px] px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30">
															MAJ en attente
														</span>
													{/if}
													{#if data.selectedCustomThemeId === t.id}
														<span class="text-[10px] px-2 py-0.5 rounded-full bg-violet-500/20 text-violet-300 border border-violet-500/30">
															Actif
														</span>
													{/if}
												</div>
												{#if t.description}
													<p class="text-xs text-slate-400 truncate mt-1">{t.description}</p>
												{/if}
												<p class="text-[11px] text-slate-500 mt-1.5">{formatDate(t.updatedAt)}</p>
											</div>
										</div>

										<div class="flex items-center justify-end gap-2 pt-3 border-t border-slate-700/30 flex-wrap">
											{#if t.status === 'DRAFT' || t.status === 'REJECTED' || t.status === 'APPROVED'}
												<button
													type="button"
													onclick={() => loadIntoEditor(t)}
													class="px-3 py-1.5 rounded-lg text-xs font-medium bg-indigo-500/15 text-indigo-300 hover:bg-indigo-500/25 transition-colors"
												>
													{t.status === 'REJECTED' ? 'Rééditer' : 'Éditer'}
												</button>
											{/if}
											{#if t.status === 'DRAFT'}
												<button
													type="button"
													disabled={busyId === t.id}
													onclick={() => handleSubmitTheme(t.id)}
													class="px-3 py-1.5 rounded-lg text-xs font-medium bg-indigo-600 text-white hover:bg-indigo-500 transition-colors disabled:opacity-50"
												>
													Soumettre
												</button>
											{/if}
											{#if t.status === 'SUBMITTED' || t.status === 'APPROVED'}
												<button
													type="button"
													disabled={busyId === t.id}
													onclick={() => askArchive(t.id)}
													class="px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-700/40 text-slate-300 hover:bg-slate-700/60 transition-colors disabled:opacity-50"
												>
													Archiver
												</button>
											{/if}
											<button
												type="button"
												disabled={busyId === t.id}
												onclick={() => askDelete(t.id)}
												class="px-3 py-1.5 rounded-lg text-xs font-medium bg-rose-500/15 text-rose-300 hover:bg-rose-500/25 transition-colors disabled:opacity-50"
											>
												Supprimer
											</button>
										</div>
									</div>
								{/each}
							</div>
						</div>
					{/if}
				{/each}
			</div>
		{/if}
	</section>
</div>

<Modal
	open={confirmModal.open}
	title={confirmModal.title}
	onclose={() => (confirmModal.open = false)}
>
	<p class="text-sm text-slate-300">{confirmModal.message}</p>
	{#snippet footer()}
		<button
			type="button"
			onclick={() => (confirmModal.open = false)}
			class="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-sm font-medium transition-colors"
		>
			Annuler
		</button>
		<button
			type="button"
			onclick={() => confirmModal.onConfirm()}
			class="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-sm font-semibold transition-colors"
		>
			{confirmModal.actionLabel}
		</button>
	{/snippet}
</Modal>

<style>
	.preview-phone {
		width: 140px;
		height: 260px;
		border-radius: 20px;
		border: 3px solid #1e293b;
		position: relative;
		overflow: hidden;
		box-shadow: 0 15px 35px -10px rgba(0, 0, 0, 0.5);
		flex-shrink: 0;
	}

	.preview-phone-inner {
		width: 100%;
		height: 100%;
		padding: 24px 10px 15px;
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 8px;
	}

	.preview-avatar {
		width: 34px;
		height: 34px;
		border-radius: 50%;
		background: linear-gradient(135deg, rgba(255, 255, 255, 0.2), rgba(255, 255, 255, 0.05));
		border: 2px solid rgba(255, 255, 255, 0.15);
		flex-shrink: 0;
	}

	.preview-btn {
		width: 100%;
		padding: 7px 10px;
		border-radius: 8px;
		font-size: 9px;
		font-weight: 600;
		text-align: center;
	}
</style>

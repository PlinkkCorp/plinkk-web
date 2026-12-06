<script lang="ts">
	import PageHeader from '$lib/components/PageHeader.svelte';
	import { toast } from '$lib/stores/toast.svelte';
	import Avatar from '@plinkk/shared/svelte/Avatar.svelte';

	let { data } = $props();

	const user = $derived(data.user);
	const catalog = $derived(data.catalog);

	let activeTab = $state<'theme' | 'decoration' | 'banner'>('theme');
	let primaryColor = $state(data.initial.primaryColor);
	let accentColor = $state(data.initial.accentColor);
	let gradientType = $state(data.initial.gradientType);
	let effect = $state(data.initial.effect);
	let frame = $state(data.initial.frame);
	let banner = $state(data.initial.banner);
	let bannerUrl = $state(data.initial.bannerUrl);
	let saving = $state(false);

	const previewBgStyle = $derived.by(() => {
		if (gradientType === 'radial') {
			return `background: radial-gradient(circle at center, ${primaryColor}, ${accentColor});`;
		}
		if (gradientType === 'animated') {
			return `background: linear-gradient(270deg, ${primaryColor}, ${accentColor}, ${primaryColor}); background-size: 200% 200%; animation: gradient-x 3s ease infinite;`;
		}
		return `background: linear-gradient(135deg, ${primaryColor}, ${accentColor});`;
	});

	const previewFrameStyle = $derived.by(() => {
		if (frame === 'neon') {
			return 'box-shadow: 0 0 0 2px rgba(139,92,246,0.8), 0 0 15px rgba(139,92,246,0.6), inset 0 0 10px rgba(139,92,246,0.4); border-radius: 16px;';
		}
		if (frame === 'glow') {
			return 'box-shadow: 0 0 0 2px rgba(16,185,129,0.8), 0 0 15px rgba(16,185,129,0.6); border-radius: 16px;';
		}
		if (frame === 'gold') {
			return 'box-shadow: 0 0 0 2px rgba(234,179,8,0.8), 0 0 15px rgba(234,179,8,0.4); border-radius: 16px;';
		}
		return '';
	});

	const previewBannerStyle = $derived.by(() => {
		const mask =
			'mask-image: linear-gradient(to bottom, black, transparent); -webkit-mask-image: linear-gradient(to bottom, black, transparent);';
		if (bannerUrl.trim()) {
			return `background-image: url('${bannerUrl.trim()}'); background-size: cover; background-position: center; ${mask}`;
		}
		if (banner === 'gradient-emerald') {
			return `background: linear-gradient(135deg, #064e3b, #10b981); ${mask}`;
		}
		if (banner === 'gradient-fuchsia') {
			return `background: linear-gradient(135deg, #701a75, #d946ef); ${mask}`;
		}
		if (banner === 'cosmos') {
			return `background: linear-gradient(to right, #0f172a, #312e81); ${mask}`;
		}
		if (banner !== 'none') {
			return `background: #1e293b; ${mask}`;
		}
		return `background: linear-gradient(to right, ${primaryColor}, ${accentColor}); ${mask}`;
	});

	function handleReset() {
		primaryColor = data.initial.primaryColor;
		accentColor = data.initial.accentColor;
		gradientType = data.initial.gradientType;
		effect = data.initial.effect;
		frame = data.initial.frame;
		banner = data.initial.banner;
		bannerUrl = data.initial.bannerUrl;
		toast.show('Modifications annulées', 'info');
	}

	async function handleSave() {
		if (saving) return;
		saving = true;
		try {
			const payload = {
				frame,
				banner,
				bannerUrl: bannerUrl.trim(),
				data: {
					primaryColor,
					accentColor,
					gradientType,
					effect
				}
			};
			const res = await fetch('/api/me/cosmetics', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify(payload)
			});
			if (res.ok) {
				toast.show('Apparence sauvegardée !', 'success');
			} else {
				const err = await res.json().catch(() => ({}));
				toast.show(err.error || 'Erreur lors de la sauvegarde', 'error');
			}
		} catch {
			toast.show('Erreur réseau lors de la sauvegarde', 'error');
		} finally {
			saving = false;
		}
	}
</script>

<svelte:head>
	<title>Cosmétiques — Plinkk</title>
</svelte:head>

<div class="space-y-6 sm:space-y-8">
	<PageHeader
		title="Apparence du Profil"
		subtitle="Personnalisez les couleurs et effets de votre carte utilisateur."
	>
		{#snippet actions()}
			<button
				type="button"
				onclick={handleReset}
				disabled={saving}
				class="px-4 py-2.5 text-sm font-medium rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 transition-colors disabled:opacity-50"
			>
				Réinitialiser
			</button>
			<button
				type="button"
				onclick={handleSave}
				disabled={saving}
				class="px-6 py-2.5 text-sm font-semibold rounded-xl bg-violet-600 hover:bg-violet-500 text-white shadow-lg shadow-violet-900/20 transition-all disabled:opacity-50"
			>
				{saving ? 'Enregistrement...' : 'Enregistrer'}
			</button>
		{/snippet}
	</PageHeader>

	<div class="grid grid-cols-1 xl:grid-cols-12 gap-6 sm:gap-8">
		<!-- Preview Column -->
		<div class="xl:col-span-5 xl:order-2">
			<div class="xl:sticky xl:top-20 space-y-6">
				<div class="bg-slate-900 border border-slate-800 rounded-3xl p-5 sm:p-6 shadow-2xl">
					<h2 class="text-xs font-bold text-slate-500 uppercase tracking-wider mb-4">
						Aperçu en direct
					</h2>

					<div class="flex justify-center">
						<div
							class="relative w-full max-w-[320px] rounded-3xl overflow-hidden bg-slate-950 border border-slate-800/50 shadow-2xl group transition-all duration-300 hover:-translate-y-1 hover:shadow-violet-500/20 hover:border-violet-500/50"
						>
							<div
								class="absolute inset-0 opacity-25 transition-opacity duration-300 group-hover:opacity-40"
								style={previewBgStyle}
							></div>

							<div
								class="absolute inset-0 pointer-events-none z-10 {effect === 'sparkles'
									? 'effect-sparkles'
									: effect === 'noise'
										? 'effect-noise'
										: ''}"
							></div>

							<div class="absolute inset-0 bg-slate-950/40 backdrop-blur-sm"></div>

							<div
								class="absolute inset-x-0 top-0 h-32 opacity-50 transition-transform duration-500 ease-out group-hover:scale-105"
								style={previewBannerStyle}
							></div>

							<div class="relative z-10 p-5 flex flex-col">
								<div class="flex justify-between items-start mb-12">
									<div
										class="relative h-14 w-14 rounded-2xl shadow-lg group-hover:scale-105 transition-transform duration-300"
									>
										<div
											class="absolute inset-0 bg-slate-900 rounded-2xl flex items-center justify-center text-lg font-bold text-slate-400 overflow-hidden ring-2 ring-white/10"
										>
											<Avatar {user} />
										</div>
										<div
											class="absolute inset-0 pointer-events-none z-20 rounded-2xl"
											style={previewFrameStyle}
										></div>
									</div>

									<span
										class="px-2 py-0.5 rounded-full text-[10px] font-bold tracking-wider uppercase border bg-white/5 border-white/10 text-slate-300 backdrop-blur-md shadow-sm"
									>
										{user?.role?.name || user?.role?.id || 'CRÉATEUR'}
									</span>
								</div>

								<div class="mt-auto pt-2">
									<div class="flex items-center justify-between gap-2">
										<h3 class="text-lg font-bold text-white tracking-tight truncate">
											{user?.userName || 'Utilisateur'}
										</h3>
										<div
											class="shrink-0 flex items-center gap-1.5 text-[10px] text-slate-400 bg-white/5 rounded-lg px-2 py-1 border border-white/5 max-w-[120px]"
										>
											<svg class="w-3 h-3 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
												<path
													stroke-linecap="round"
													stroke-linejoin="round"
													stroke-width="2"
													d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
												/>
											</svg>
											<span class="truncate">{user?.publicEmail || user?.email || 'email@exemple.com'}</span>
										</div>
									</div>
									<p class="text-xs text-slate-500 font-medium truncate">@{user?.id}</p>
								</div>

								<div class="mt-4 flex items-center gap-2">
									<span
										class="flex-1 flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-white text-slate-950 text-xs font-bold shadow-lg shadow-white/5"
									>
										<span>Voir</span>
										<svg class="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
											<path
												stroke-linecap="round"
												stroke-linejoin="round"
												stroke-width="2"
												d="M17 8l4 4m0 0l-4 4m4-4H3"
											/>
										</svg>
									</span>
									<span
										class="p-2 rounded-xl bg-white/5 text-white border border-white/10 backdrop-blur-md"
									>
										<svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
											<path
												stroke-linecap="round"
												stroke-linejoin="round"
												stroke-width="2"
												d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z"
											/>
										</svg>
									</span>
								</div>
							</div>
						</div>
					</div>
				</div>
			</div>
		</div>

		<!-- Controls Column -->
		<div class="xl:col-span-7 xl:order-1 space-y-6">
			<div class="flex gap-2 overflow-x-auto pb-2 border-b border-slate-800">
				<button
					type="button"
					onclick={() => (activeTab = 'theme')}
					class="px-4 py-2 rounded-xl text-sm font-medium transition-colors whitespace-nowrap {activeTab ===
					'theme'
						? 'bg-violet-600 text-white'
						: 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'}"
				>
					Thème & Couleurs
				</button>
				<button
					type="button"
					onclick={() => (activeTab = 'decoration')}
					class="px-4 py-2 rounded-xl text-sm font-medium transition-colors whitespace-nowrap {activeTab ===
					'decoration'
						? 'bg-violet-600 text-white'
						: 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'}"
				>
					Décorations
				</button>
				<button
					type="button"
					onclick={() => (activeTab = 'banner')}
					class="px-4 py-2 rounded-xl text-sm font-medium transition-colors whitespace-nowrap {activeTab ===
					'banner'
						? 'bg-violet-600 text-white'
						: 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'}"
				>
					Bannière
				</button>
			</div>

			{#if activeTab === 'theme'}
				<div class="space-y-8">
					<div class="space-y-4">
						<h3 class="text-lg font-semibold text-white">Couleurs du Profil</h3>
						<div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
							<div class="bg-slate-900 border border-slate-800 p-4 rounded-2xl">
								<label for="primaryColor" class="block text-xs font-medium text-slate-400 mb-2">
									Couleur Primaire
								</label>
								<div class="flex items-center gap-3">
									<input
										id="primaryColor"
										type="color"
										bind:value={primaryColor}
										class="h-10 w-10 rounded-lg cursor-pointer bg-transparent border-0 p-0 shrink-0"
									/>
									<input
										type="text"
										bind:value={primaryColor}
										aria-label="Code hexadécimal couleur primaire"
										class="flex-1 min-w-0 bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white font-mono"
									/>
								</div>
							</div>

							<div class="bg-slate-900 border border-slate-800 p-4 rounded-2xl">
								<label for="accentColor" class="block text-xs font-medium text-slate-400 mb-2">
									Couleur Secondaire
								</label>
								<div class="flex items-center gap-3">
									<input
										id="accentColor"
										type="color"
										bind:value={accentColor}
										class="h-10 w-10 rounded-lg cursor-pointer bg-transparent border-0 p-0 shrink-0"
									/>
									<input
										type="text"
										bind:value={accentColor}
										aria-label="Code hexadécimal couleur secondaire"
										class="flex-1 min-w-0 bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white font-mono"
									/>
								</div>
							</div>
						</div>
					</div>

					<div class="space-y-4">
						<h3 class="text-lg font-semibold text-white">Style du Dégradé</h3>
						<div class="grid grid-cols-2 sm:grid-cols-3 gap-3">
							<button
								type="button"
								onclick={() => (gradientType = 'linear')}
								class="p-3 rounded-xl border bg-slate-900 transition-all text-center {gradientType ===
								'linear'
									? 'ring-2 ring-violet-500 border-transparent'
									: 'border-slate-800 hover:border-violet-500/60'}"
							>
								<div class="h-10 w-full rounded-lg bg-gradient-to-r from-violet-600 to-slate-900 mb-2"></div>
								<span class="text-xs text-slate-300">Linéaire</span>
							</button>

							<button
								type="button"
								onclick={() => (gradientType = 'radial')}
								class="p-3 rounded-xl border bg-slate-900 transition-all text-center {gradientType ===
								'radial'
									? 'ring-2 ring-violet-500 border-transparent'
									: 'border-slate-800 hover:border-violet-500/60'}"
							>
								<div
									class="h-10 w-full rounded-lg bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-violet-600 to-slate-900 mb-2"
								></div>
								<span class="text-xs text-slate-300">Radial</span>
							</button>

							<button
								type="button"
								onclick={() => (gradientType = 'animated')}
								class="p-3 rounded-xl border bg-slate-900 transition-all text-center {gradientType ===
								'animated'
									? 'ring-2 ring-violet-500 border-transparent'
									: 'border-slate-800 hover:border-violet-500/60'}"
							>
								<div
									class="h-10 w-full rounded-lg bg-gradient-to-r from-violet-600 via-fuchsia-500 to-violet-600 bg-[length:200%_100%] animate-gradient-x mb-2"
								></div>
								<span class="text-xs text-slate-300">Animé</span>
							</button>
						</div>
					</div>

					<div class="space-y-4">
						<h3 class="text-lg font-semibold text-white">Effets Visuels</h3>
						<div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
							{#each catalog.effects as eff (eff.key)}
								<button
									type="button"
									disabled={eff.locked}
									onclick={() => !eff.locked && (effect = eff.key)}
									class="p-4 rounded-xl border bg-slate-900 hover:bg-slate-800 transition-all text-left relative overflow-hidden {effect ===
									eff.key
										? 'ring-2 ring-violet-500 border-transparent'
										: 'border-slate-800'} {eff.locked ? 'opacity-60 cursor-not-allowed' : ''}"
								>
									<span class="block text-sm font-medium text-white pr-6">{eff.label}</span>
									{#if eff.locked}
										<div class="absolute top-1/2 right-4 -translate-y-1/2 text-violet-400" title="Premium requis">
											<svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
												<path
													stroke-linecap="round"
													stroke-linejoin="round"
													stroke-width="2"
													d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
												/>
											</svg>
										</div>
									{/if}
								</button>
							{/each}
						</div>
					</div>
				</div>
			{:else if activeTab === 'decoration'}
				<div class="space-y-4">
					<h3 class="text-lg font-semibold text-white">Cadre d'Avatar</h3>
					<div class="grid grid-cols-2 sm:grid-cols-4 gap-4">
						{#each catalog.frames as fr (fr.key)}
							<button
								type="button"
								disabled={fr.locked}
								onclick={() => !fr.locked && (frame = fr.key)}
								class="group relative aspect-square rounded-2xl border bg-slate-900 transition-all flex flex-col items-center justify-center gap-2 {frame ===
								fr.key
									? 'ring-2 ring-violet-500 border-transparent'
									: 'border-slate-800 hover:border-violet-500/60'} {fr.locked
									? 'opacity-60 cursor-not-allowed'
									: ''}"
							>
								<div class="h-12 w-12 rounded-full bg-slate-800 relative">
									<div
										class="absolute inset-0 rounded-full border-2 border-transparent group-hover:border-violet-500/50 transition-colors"
									></div>
								</div>
								<span class="text-xs text-slate-300">{fr.label}</span>
								{#if fr.locked}
									<div class="absolute top-2 right-2 text-violet-400" title="Premium requis">
										<svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
											<path
												stroke-linecap="round"
												stroke-linejoin="round"
												stroke-width="2"
												d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
											/>
										</svg>
									</div>
								{/if}
							</button>
						{/each}
					</div>
				</div>
			{:else}
				<div class="space-y-6">
					<div class="space-y-3">
						<label for="bannerUrlInput" class="block text-lg font-semibold text-white">
							URL de Bannière Personnalisée
						</label>
						<input
							id="bannerUrlInput"
							type="url"
							bind:value={bannerUrl}
							disabled={data.bannerLocked}
							placeholder="https://exemple.com/image.gif"
							class="w-full bg-slate-900 border border-slate-800 rounded-xl px-4 py-3 text-white placeholder-slate-500 focus:ring-2 focus:ring-violet-500 focus:border-transparent outline-none transition-all disabled:opacity-50"
						/>
						<p class="text-xs text-slate-500">
							Supporte les images, GIFs et vidéos MP4.
							{#if data.bannerLocked}
								<a href="/premium" class="text-violet-400 hover:underline ml-1">Passer à Premium pour débloquer →</a>
							{/if}
						</p>
					</div>

					<div>
						<h4 class="text-sm font-medium text-slate-400 mb-3">Prédéfinis</h4>
						<div class="grid grid-cols-2 sm:grid-cols-3 gap-3">
							{#each catalog.banners as b (b.key)}
								<button
									type="button"
									disabled={b.locked}
									onclick={() => {
										if (!b.locked) {
											banner = b.key;
											if (b.key !== 'custom-gif') bannerUrl = '';
										}
									}}
									class="h-20 rounded-xl bg-slate-900 border overflow-hidden relative transition-all {banner ===
									b.key
										? 'ring-2 ring-violet-500 border-transparent'
										: 'border-slate-800 hover:border-violet-500/60'} {b.locked
										? 'opacity-60 cursor-not-allowed'
										: ''}"
								>
									<div
										class="absolute inset-0 flex items-center justify-center bg-black/40 hover:bg-black/20 transition-colors"
									>
										<span class="text-xs font-medium text-white text-center px-2">{b.label}</span>
									</div>
									{#if b.locked}
										<div class="absolute top-2 right-2 text-violet-400" title="Premium requis">
											<svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
												<path
													stroke-linecap="round"
													stroke-linejoin="round"
													stroke-width="2"
													d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
												/>
											</svg>
										</div>
									{/if}
								</button>
							{/each}
						</div>
					</div>
				</div>
			{/if}
		</div>
	</div>
</div>

<style>
	@keyframes gradient-x {
		0%,
		100% {
			background-position: 0% 50%;
		}
		50% {
			background-position: 100% 50%;
		}
	}

	.animate-gradient-x {
		animation: gradient-x 3s ease infinite;
	}

	.effect-sparkles {
		background-image: url("data:image/svg+xml,%3Csvg width='20' height='20' viewBox='0 0 20 20' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='M10 0L12 8L20 10L12 12L10 20L8 12L0 10L8 8L10 0Z' fill='rgba(255,255,255,0.1)'/%3E%3C/svg%3E");
	}

	.effect-noise {
		background-image: url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.65' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)' opacity='0.05'/%3E%3C/svg%3E");
	}
</style>

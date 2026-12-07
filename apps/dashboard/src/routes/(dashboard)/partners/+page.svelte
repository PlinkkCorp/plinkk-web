<script lang="ts">
	import { EmptyState } from '@kotbo/ui';
	import PageHeader from '$lib/components/PageHeader.svelte';

	let { data } = $props();

	const completedSet = $derived(new Set(data.userQuests));

	function safeHref(raw: string): string {
		try {
			const parsed = new URL(raw);
			return parsed.protocol === 'http:' || parsed.protocol === 'https:' ? raw : '#';
		} catch {
			return raw.startsWith('/') ? raw : '#';
		}
	}
</script>

<svelte:head>
	<title>Partenaires — Plinkk</title>
</svelte:head>

<div class="space-y-8 min-w-0">
	<PageHeader
		title="Partenaires"
		subtitle="Découvrez nos partenaires et complétez des quêtes pour gagner des Gems."
	/>

	<div class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6 sm:gap-8">
		{#if data.partners.length === 0}
			<div class="col-span-full">
				<EmptyState
					icon="usersfour"
					title="Aucun partenaire pour le moment"
					description="Les nouveaux partenaires et leurs quêtes apparaîtront ici."
				/>
			</div>
		{:else}
			{#each data.partners as partner (partner.id)}
				<div
					class="bg-slate-900 border border-slate-800 rounded-3xl overflow-hidden hover:border-slate-700 transition-all duration-300 flex flex-col group shadow-xl min-w-0"
				>
					<!-- Banner & Logo -->
					<div class="h-32 bg-slate-800 relative">
						{#if partner.bannerUrl}
							<img
								src={partner.bannerUrl}
								alt={partner.name}
								class="w-full h-full object-cover opacity-60 group-hover:opacity-80 transition-opacity duration-500"
							/>
						{/if}
						<div class="absolute inset-0 bg-gradient-to-t from-slate-900 via-slate-900/40 to-transparent"></div>

						<div class="absolute -bottom-6 left-6">
							<div
								class="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-slate-950 border-4 border-slate-900 overflow-hidden flex items-center justify-center shadow-2xl"
							>
								{#if partner.logoUrl}
									<img src={partner.logoUrl} alt={partner.name} class="w-full h-full object-contain p-2" />
								{:else}
									<span class="text-2xl font-bold text-slate-500">{partner.name.charAt(0)}</span>
								{/if}
							</div>
						</div>

						{#if partner.url}
							<a
								href={safeHref(partner.url)}
								target="_blank"
								rel="noopener noreferrer"
								class="absolute top-4 right-4 p-2.5 rounded-xl bg-slate-950/50 backdrop-blur-md border border-white/10 text-white/70 hover:text-white transition-all"
								title="Visiter le site"
								aria-label="Visiter le site"
							>
								<svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
									<path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
									<polyline points="15 3 21 3 21 9" />
									<line x1="10" y1="14" x2="21" y2="3" />
								</svg>
							</a>
						{/if}
					</div>

					<!-- Content -->
					<div class="p-6 pt-10 flex-1 flex flex-col min-w-0">
						<div class="flex items-start justify-between gap-2 mb-3">
							<h3 class="text-xl font-bold text-white tracking-tight group-hover:text-violet-400 transition-colors truncate">
								{partner.name}
							</h3>
							<span
								class="px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase tracking-widest shrink-0 {partner.isActive
									? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
									: 'bg-slate-800 text-slate-500 border border-slate-700'}"
							>
								{partner.isActive ? 'Actif' : 'Archivé'}
							</span>
						</div>

						<p class="text-slate-400 text-sm leading-relaxed mb-6 line-clamp-3">
							{partner.description || "Ce partenaire n'a pas encore de description détaillée."}
						</p>

						<!-- Quests -->
						<div class="space-y-3 mt-auto">
							<div class="flex items-center justify-between">
								<h4 class="text-[10px] font-bold text-slate-500 uppercase tracking-[0.2em]">
									Quêtes Disponibles
								</h4>
								<span class="text-xs font-bold text-slate-400 bg-slate-800/50 px-2.5 py-1 rounded-lg">
									{partner.quests.length}
								</span>
							</div>

							{#if partner.quests.length > 0}
								<div class="space-y-2.5">
									{#each partner.quests.slice(0, 4) as q (q.id)}
										{@const isCompleted = completedSet.has(q.id)}
										<div
											class="p-3.5 bg-slate-950/40 border border-slate-800/60 rounded-2xl flex items-center justify-between gap-3 {isCompleted
												? 'opacity-60'
												: 'hover:bg-slate-800/30'}"
										>
											<div class="min-w-0 flex-1">
												<div class="font-bold text-white truncate text-sm">{q.title}</div>
												<div class="inline-flex items-center gap-1.5 px-2 py-0.5 mt-1.5 rounded-lg bg-violet-500/10 border border-violet-500/20">
													{#if data.cdnUrl}
														<img src="{data.cdnUrl}/icons/gems.svg" alt="Gems" class="w-3.5 h-3.5 shrink-0" />
													{:else}
														<span class="text-violet-400 text-xs">💎</span>
													{/if}
													<span class="text-violet-400 font-bold text-[11px]">{q.rewardGems}</span>
												</div>
											</div>

											{#if isCompleted}
												<span class="px-2.5 py-1 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-[10px] font-bold uppercase shrink-0">
													Accomplie
												</span>
											{:else if q.isActive}
												<a
													href="/partnership/quest/{q.id}/start"
													target="_blank"
													rel="noopener noreferrer"
													class="w-9 h-9 flex items-center justify-center bg-violet-600 hover:bg-violet-500 text-white rounded-xl transition-all shrink-0"
													title="Démarrer la quête"
													aria-label="Démarrer la quête"
												>
													<svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="3" viewBox="0 0 24 24">
														<polyline points="9 18 15 12 9 6" />
													</svg>
												</a>
											{:else}
												<span class="text-[10px] font-bold text-slate-600 uppercase shrink-0">Offline</span>
											{/if}
										</div>
									{/each}
									{#if partner.quests.length > 4}
										<p class="text-center text-[10px] text-slate-500 font-bold uppercase tracking-widest pt-1">
											+ {partner.quests.length - 4} autres quêtes
										</p>
									{/if}
								</div>
							{:else}
								<div class="py-6 px-4 bg-slate-950/20 border-2 border-dashed border-slate-800/50 rounded-2xl text-center">
									<p class="text-xs text-slate-600 italic">Aucune quête disponible pour le moment.</p>
								</div>
							{/if}
						</div>
					</div>
				</div>
			{/each}
		{/if}
	</div>
</div>

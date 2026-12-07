<script lang="ts">
	import { Button, EmptyState, FormInput, FormSelect } from '@kotbo/ui';
	import Head from '$lib/components/Head.svelte';
	import Avatar from '$lib/components/Avatar.svelte';
	import type { PageData } from './$types';

	export let data: PageData;

	let searchQuery = '';
	let sortBy = 'name-asc';

	$: filteredPlinkks = data.plinkks.filter((p: any) => {
		const searchStr = `${p.name} ${p.slug} ${p.user?.userName || ''} ${p.settings?.affichageEmail || ''}`.toLowerCase();
		return searchStr.includes(searchQuery.toLowerCase());
	});

	$: sortedPlinkks = [...filteredPlinkks].sort((a: any, b: any) => {
		const nameA = (a.name || '').toLowerCase();
		const nameB = (b.name || '').toLowerCase();
		const slugA = (a.slug || '').toLowerCase();
		const slugB = (b.slug || '').toLowerCase();

		switch (sortBy) {
			case 'name-asc': return nameA.localeCompare(nameB);
			case 'name-desc': return nameB.localeCompare(nameA);
			case 'id-asc': return slugA.localeCompare(slugB);
			case 'id-desc': return slugB.localeCompare(slugA);
			default: return 0;
		}
	});

	function copyToClipboard(slug: string) {
		const url = `${window.location.origin}/${slug}`;
		navigator.clipboard.writeText(url).then(() => {
			// Could add a toast here
		});
	}

	function getBannerStyle(cosmetics: any, data: any) {
		if (cosmetics.bannerUrl) return `background-image: url('${cosmetics.bannerUrl}')`;
		if (cosmetics.banner === 'gradient-emerald') return 'background: linear-gradient(135deg, #064e3b, #10b981)';
		if (cosmetics.banner === 'gradient-fuchsia') return 'background: linear-gradient(135deg, #701a75, #d946ef)';
		if (cosmetics.banner === 'cosmos') return 'background: linear-gradient(to right, #0f172a, #312e81)';
		return `background: linear-gradient(to right, ${data.primaryColor || '#1e293b'}, ${data.accentColor || '#0f172a'})`;
	}

	function getFrameStyle(frame: string) {
		if (frame === 'neon') return 'box-shadow: 0 0 0 2px rgba(139,92,246,0.8), 0 0 15px rgba(139,92,246,0.6), inset 0 0 10px rgba(139,92,246,0.4); border-radius: 12px;';
		if (frame === 'glow') return 'box-shadow: 0 0 0 2px rgba(16,185,129,0.8), 0 0 15px rgba(16,185,129,0.6); border-radius: 12px;';
		if (frame === 'gold') return 'box-shadow: 0 0 0 2px rgba(234,179,8,0.8), 0 0 15px rgba(234,179,8,0.4); border-radius: 12px;';
		return '';
	}
</script>

<Head title="Utilisateurs" description="Tous les profils hébergés sur Plinkk." />

<main class="max-w-[1600px] mx-auto px-4 sm:px-6 pb-12 pt-20 sm:pt-24 space-y-6 sm:space-y-8">
	<div class="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
		<div class="space-y-1 min-w-0">
			<h1 class="text-2xl font-bold tracking-tight text-white">Tous les profils hébergés</h1>
			<p class="text-sm text-slate-400">Découvrez les comptes publics Plinkk.</p>
		</div>

		<div class="w-full md:w-auto flex flex-col sm:flex-row gap-3 min-w-0">
			<div class="flex-1 min-w-0 sm:min-w-64">
				<FormInput
					bind:value={searchQuery}
					type="text"
					icon="search"
					placeholder="Rechercher (nom, @id, email)"
					className="w-full"
				/>
			</div>
			<div class="flex flex-wrap sm:flex-nowrap gap-3">
				<FormSelect bind:value={sortBy} ariaLabel="Trier par" className="w-full">
					<option value="name-asc">Nom (A→Z)</option>
					<option value="name-desc">Nom (Z→A)</option>
					<option value="id-asc">@Id (A→Z)</option>
					<option value="id-desc">@Id (Z→A)</option>
				</FormSelect>
				<Button
					variant="secondary"
					onclick={() => {
						searchQuery = '';
						sortBy = 'name-asc';
					}}
				>
					Réinitialiser
				</Button>
			</div>
		</div>
	</div>

	<div class="flex items-center justify-between px-1 text-xs font-medium text-slate-500">
		<p>Total: <span class="text-slate-300">{data.plinkks.length}</span></p>
		<p class="hidden sm:block"><span class="text-slate-300">{sortedPlinkks.length}</span> affiché(s)</p>
	</div>

	{#if sortedPlinkks.length === 0}
		<EmptyState
			title="Aucun Plinkks pour le moment"
			description="Les Plinkks publics s’afficheront ici."
			reason="nothing-matches"
		/>
	{:else}
		<ul class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
			{#each sortedPlinkks as plinkk}
				{@const user = plinkk.user || {}}
				{@const cosmetics = user.cosmetics || {}}
				{@const data_cosm = cosmetics.data || {}}
				{@const isBanned = user.email && data.bannedEmails[user.email]}
				<li class="min-w-0 group relative flex flex-col h-full rounded-3xl overflow-hidden transition-all duration-300 hover:-translate-y-1 hover:scale-[1.02] bg-slate-950 border border-slate-800/50 hover:border-violet-500/50">
					<div class="absolute inset-x-0 top-0 h-32 bg-cover bg-center opacity-50" style={getBannerStyle(cosmetics, data_cosm)}></div>
					<div class="relative z-10 p-5 flex flex-col h-full min-w-0">
						<div class="flex justify-between items-start mb-2">
							<div class="relative h-16 w-16 shrink-0 rounded-2xl overflow-hidden ring-2 ring-white/10" style={getFrameStyle(cosmetics.frame)}>
								<Avatar user={{ ...user, userName: plinkk.name, id: plinkk.slug, profileImage: plinkk.settings?.profileImage }} />
							</div>
							{#if isBanned}
								<span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold tracking-wider uppercase bg-rose-500/15 border border-rose-500/30 text-rose-400">Banni</span>
							{/if}
						</div>
						<div class="mt-auto pt-2 min-w-0">
							<h3 class="text-lg font-bold text-white truncate">{plinkk.name}</h3>
							<div class="flex items-center justify-between gap-2 text-xs text-slate-500">
								<span class="truncate">@{user.userName || plinkk.slug}</span>
								<span class="shrink-0">/{plinkk.slug}</span>
							</div>
						</div>
						<div class="mt-4 flex items-center gap-2">
							<Button href="/p/{plinkk.slug}" variant="primary" size="sm" class="flex-1">
								Voir
							</Button>
							<Button
								type="button"
								variant="secondary"
								size="sm"
								aria-label="Copier le lien"
								icon="copy"
								onclick={() => copyToClipboard(plinkk.slug)}
							/>
						</div>
					</div>
				</li>
			{/each}
		</ul>
	{/if}
</main>

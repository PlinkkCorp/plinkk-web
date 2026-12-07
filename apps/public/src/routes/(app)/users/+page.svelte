<script lang="ts">
	import { Button, EmptyState, FormInput, FormSelect } from '@kotbo/ui';
	import Head from '$lib/components/Head.svelte';
	import Avatar from '@plinkk/shared/svelte/Avatar.svelte';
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
			case 'name-asc':
				return nameA.localeCompare(nameB);
			case 'name-desc':
				return nameB.localeCompare(nameA);
			case 'id-asc':
				return slugA.localeCompare(slugB);
			case 'id-desc':
				return slugB.localeCompare(slugA);
			default:
				return 0;
		}
	});

	function copyToClipboard(slug: string) {
		const url = `${window.location.origin}/${slug}`;
		navigator.clipboard.writeText(url).then(() => {
			// Could add a toast here
		});
	}

	function isSafeColor(color: unknown): color is string {
		if (typeof color !== 'string') return false;
		const trimmed = color.trim();
		return /^#([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(trimmed) || /^(rgb|hsl)a?\(\s*[\d.%\s,/+-]+\s*\)$/i.test(trimmed);
	}

	function isSafeBannerUrl(url: unknown): url is string {
		if (typeof url !== 'string') return false;
		const trimmed = url.trim();
		if (/["'()<>\\;\r\n]/.test(trimmed)) return false;
		return /^https?:\/\//i.test(trimmed) || /^\/(?!\/)/.test(trimmed);
	}

	function getBannerStyle(cosmetics: any, data: any) {
		if (isSafeBannerUrl(cosmetics.bannerUrl)) return `background-image: url('${cosmetics.bannerUrl.trim()}')`;
		if (cosmetics.banner === 'gradient-emerald') return 'background: linear-gradient(135deg, #064e3b, #10b981)';
		if (cosmetics.banner === 'gradient-fuchsia') return 'background: linear-gradient(135deg, #701a75, #d946ef)';
		if (cosmetics.banner === 'cosmos') return 'background: linear-gradient(to right, #0f172a, #312e81)';
		const primary = isSafeColor(data.primaryColor) ? data.primaryColor : '#f1f1f4';
		const accent = isSafeColor(data.accentColor) ? data.accentColor : '#e4e4e7';
		return `background: linear-gradient(to right, ${primary}, ${accent})`;
	}

	function getFrameStyle(frame: string) {
		if (frame === 'neon')
			return 'box-shadow: 0 0 0 2px rgba(139,92,246,0.8), 0 0 15px rgba(139,92,246,0.6), inset 0 0 10px rgba(139,92,246,0.4); border-radius: 8px;';
		if (frame === 'glow')
			return 'box-shadow: 0 0 0 2px rgba(16,185,129,0.8), 0 0 15px rgba(16,185,129,0.6); border-radius: 8px;';
		if (frame === 'gold')
			return 'box-shadow: 0 0 0 2px rgba(234,179,8,0.8), 0 0 15px rgba(234,179,8,0.4); border-radius: 8px;';
		return '';
	}
</script>

<Head title="Utilisateurs" description="Tous les profils hébergés sur Plinkk." />

<div class="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 pb-16 pt-14 sm:pt-20 space-y-6 sm:space-y-8">
	<div class="flex flex-col md:flex-row md:items-end md:justify-between gap-4 border-b border-[#ECECEF] dark:border-[#1F1F24] pb-6">
		<div class="space-y-1 min-w-0">
			<p class="text-sm font-semibold text-[#1D4ED8] dark:text-[#60A5FA]">Annuaire public</p>
			<h1 class="text-2xl sm:text-3xl font-extrabold tracking-[-0.025em] text-[#111113] dark:text-[#FAFAFA]">Tous les profils hébergés</h1>
			<p class="text-sm text-[#52525B] dark:text-[#A1A1AA]">Découvrez les comptes publics Plinkk.</p>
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

	<div class="flex items-center justify-between px-1 text-xs font-medium text-[#71717A]">
		<p>Total : <span class="text-[#111113] dark:text-[#FAFAFA] font-semibold tabular-nums">{data.plinkks.length}</span></p>
		<p class="hidden sm:block"><span class="text-[#111113] dark:text-[#FAFAFA] font-semibold tabular-nums">{sortedPlinkks.length}</span> affiché(s)</p>
	</div>

	{#if sortedPlinkks.length === 0}
		<EmptyState
			title="Aucun Plinkk pour le moment"
			description="Les Plinkks publics s’afficheront ici."
			reason="nothing-matches"
		/>
	{:else}
		<ul class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
			{#each sortedPlinkks as plinkk (plinkk.slug || plinkk.id)}
				{@const user = plinkk.user || {}}
				{@const cosmetics = user.cosmetics || {}}
				{@const data_cosm = cosmetics.data || {}}
				{@const isBanned = Boolean(user.email && (data.bannedEmails as Record<string, unknown>)?.[user.email])}
				<li class="user-card min-w-0 group relative flex flex-col h-full rounded-lg overflow-hidden bg-[#FFFFFF] dark:bg-[#16161A] border border-[#E4E4E7] dark:border-[#27272D] shadow-[0_1px_2px_rgba(17,17,19,0.04)] hover:border-[#D4D4D8] dark:hover:border-[#3F3F46]">
					<div class="absolute inset-x-0 top-0 h-28 bg-cover bg-center opacity-70" style={getBannerStyle(cosmetics, data_cosm)}></div>
					<div class="absolute inset-x-0 top-0 h-28 bg-gradient-to-t from-[#FFFFFF] via-[#FFFFFF]/40 dark:from-[#16161A] dark:via-[#16161A]/45 to-transparent"></div>
					<div class="relative z-10 p-5 flex flex-col h-full min-w-0">
						<div class="flex justify-between items-start mb-3">
							<div class="relative h-14 w-14 shrink-0 rounded-lg overflow-hidden ring-1 ring-[#E4E4E7] dark:ring-[#27272D] bg-[#FFFFFF] dark:bg-[#09090B]" style={getFrameStyle(cosmetics.frame)}>
								<Avatar user={{ ...user, userName: plinkk.name, id: plinkk.slug, profileImage: plinkk.settings?.profileImage }} />
							</div>
							{#if isBanned}
								<span class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-[11px] font-semibold tracking-wider uppercase bg-[#FEF2F2] dark:bg-[#EF4444]/12 border border-[#FECACA] dark:border-[#EF4444]/28 text-[#B91C1C] dark:text-[#F87171]">
									Banni
								</span>
							{/if}
						</div>
						<div class="mt-auto pt-2 min-w-0">
							<h3 class="text-base font-bold text-[#111113] dark:text-[#FAFAFA] truncate">{plinkk.name}</h3>
							<div class="mt-1 flex items-center justify-between gap-2 text-xs text-[#71717A]">
								<span class="truncate">@{user.userName || plinkk.slug}</span>
								<span class="shrink-0 text-[#52525B] dark:text-[#A1A1AA]">/{plinkk.slug}</span>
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
</div>

<style>
	@media (prefers-reduced-motion: no-preference) {
		.user-card {
			transition: transform 200ms ease, border-color 200ms ease;
		}
		.user-card:hover {
			transform: translateY(-2px);
		}
	}
</style>

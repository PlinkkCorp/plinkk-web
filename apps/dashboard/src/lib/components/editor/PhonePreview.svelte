<script lang="ts">
	let { plinkk, user = null }: { plinkk: any; user?: any } = $props();

	const backgroundStyle = $derived.by(() => {
		const bgType = plinkk?.backgroundType || 'color';
		const bg = plinkk?.background;

		if (bgType === 'gradient' && Array.isArray(bg) && bg.length >= 2) {
			return `background: linear-gradient(135deg, ${bg.join(', ')});`;
		}
		if (bgType === 'color' && typeof bg === 'string' && bg.trim()) {
			return `background-color: ${bg};`;
		}
		if (typeof bg === 'string' && bg.startsWith('#')) {
			return `background-color: ${bg};`;
		}
		return 'background: linear-gradient(160deg, #0f172a 0%, #1e1b4b 55%, #090d16 100%);';
	});

	const textColor = $derived(plinkk?.textColor || '#f8fafc');
	const buttonBg = $derived(plinkk?.buttonColor || 'rgba(255, 255, 255, 0.1)');
	const buttonText = $derived(plinkk?.buttonTextColor || textColor);

	const buttonRadiusClass = $derived.by(() => {
		switch (plinkk?.buttonStyle) {
			case 'pill':
			case 'rounded-full':
				return 'rounded-full';
			case 'square':
			case 'rounded-none':
				return 'rounded-none';
			case 'soft':
			case 'rounded-lg':
				return 'rounded-lg';
			default:
				return 'rounded-2xl';
		}
	});

	const isOutline = $derived(plinkk?.buttonStyle === 'outline');
	const isGrid = $derived(plinkk?.layout === 'grid');

	const activeLinks = $derived(
		Array.isArray(plinkk?.links)
			? plinkk.links.filter((l: any) => l && l.isActive !== false)
			: []
	);

	const activeSocials = $derived(
		Array.isArray(plinkk?.socialIcons)
			? plinkk.socialIcons.filter((s: any) => s && s.isActive !== false)
			: []
	);

	const activeLabels = $derived(
		Array.isArray(plinkk?.labels)
			? plinkk.labels.filter((l: any) => l && l.isActive !== false)
			: []
	);

	const displayName = $derived(plinkk?.displayName || plinkk?.slug || 'Mon Plinkk');
	const avatarUrl = $derived(plinkk?.avatar || user?.avatar || '');
	const initials = $derived(displayName.slice(0, 2).toUpperCase());
</script>

<div
	class="w-full h-full overflow-y-auto scrollbar-hide flex flex-col justify-between px-4 py-6 select-none transition-all duration-300"
	style="{backgroundStyle} color: {textColor}; font-family: {plinkk?.font || 'inherit'};"
>
	<div class="space-y-5">
		<!-- Status / Labels -->
		{#if activeLabels.length > 0}
			<div class="flex flex-wrap justify-center gap-1.5">
				{#each activeLabels as label}
					<span
						class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-white/10 backdrop-blur-sm border border-white/15"
					>
						{#if label.emoji}<span>{label.emoji}</span>{/if}
						<span>{label.text || label.name || ''}</span>
					</span>
				{/each}
			</div>
		{/if}

		<!-- Profile Header -->
		<div class="flex flex-col items-center text-center space-y-2.5 pt-2">
			{#if avatarUrl}
				<img
					src={avatarUrl}
					alt={displayName}
					class="w-20 h-20 rounded-full object-cover border-2 border-white/20 shadow-lg"
				/>
			{:else}
				<div
					class="w-20 h-20 rounded-full bg-violet-600/30 border-2 border-violet-400/40 flex items-center justify-center text-xl font-bold shadow-lg"
				>
					{initials}
				</div>
			{/if}

			<div class="space-y-1 max-w-full px-2">
				<h2 class="text-base font-bold tracking-tight truncate">
					{displayName}
				</h2>
				{#if plinkk?.bio}
					<p class="text-xs opacity-80 leading-relaxed line-clamp-3">
						{plinkk.bio}
					</p>
				{/if}
			</div>
		</div>

		<!-- Social Icons -->
		{#if activeSocials.length > 0}
			<div class="flex flex-wrap items-center justify-center gap-2.5">
				{#each activeSocials as social}
					<div
						class="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 flex items-center justify-center text-xs font-semibold transition-colors"
						title={social.icon || social.platform || ''}
					>
						{(social.icon || social.platform || '?').slice(0, 2).toUpperCase()}
					</div>
				{/each}
			</div>
		{/if}

		<!-- Links -->
		{#if activeLinks.length > 0}
			<div class={isGrid ? 'grid grid-cols-2 gap-2.5' : 'flex flex-col gap-2.5'}>
				{#each activeLinks as link}
					<div
						class="w-full px-3.5 py-3 {buttonRadiusClass} flex items-center justify-between gap-2.5 transition-all backdrop-blur-sm {isOutline
							? 'bg-transparent border-2'
							: 'border border-white/15 shadow-sm'}"
						style={isOutline
							? `border-color: ${buttonText}; color: ${buttonText};`
							: `background-color: ${buttonBg}; color: ${buttonText};`}
					>
						<div class="flex items-center gap-2.5 min-w-0">
							{#if link.icon}
								<span class="text-sm shrink-0 opacity-90">{link.icon}</span>
							{/if}
							<span class="text-xs font-semibold truncate">
								{link.title || link.url || 'Lien'}
							</span>
						</div>
						<svg
							class="w-3.5 h-3.5 shrink-0 opacity-60"
							viewBox="0 0 24 24"
							fill="none"
							stroke="currentColor"
							stroke-width="2"
						>
							<path d="M9 18l6-6-6-6" />
						</svg>
					</div>
				{/each}
			</div>
		{:else}
			<div class="py-8 text-center opacity-50 text-xs">
				Aucun lien actif pour le moment
			</div>
		{/if}
	</div>

	<!-- Footer -->
	{#if !plinkk?.hideBranding}
		<div class="pt-6 pb-2 text-center">
			<span class="text-[10px] font-semibold tracking-widest uppercase opacity-40">
				Plinkk
			</span>
		</div>
	{/if}
</div>

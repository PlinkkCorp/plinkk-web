<script lang="ts">
	import { Button, EmptyState, FormInput, Modal, Tabs } from '@kotbo/ui';

	export let show = false;
	export let email = '';
	export let onselect: (url: string) => void = () => {};
	export let onclose: () => void = () => {};

	let activeTab = 'library';
	let iconCatalog: any[] = [];
	let userUploads: any[] = [];
	let isLoadingIcons = false;
	let isLoadingUploads = false;
	let iconSearch = '';
	let uploadSearch = '';
	let gravatarUrl = '';

	const tabs = [
		{ id: 'library', label: 'Bibliothèque', icon: 'layout-grid' },
		{ id: 'uploads', label: 'Mes images', icon: 'upload' },
		{ id: 'gravatar', label: 'Gravatar', icon: 'user' }
	];

	$: filteredIcons = iconCatalog.filter(i => 
		!iconSearch || 
		(i.displayName && i.displayName.toLowerCase().includes(iconSearch.toLowerCase())) || 
		i.slug.includes(iconSearch.toLowerCase())
	);

	$: filteredUploads = userUploads.filter(u => 
		!uploadSearch || (u.name && u.name.toLowerCase().includes(uploadSearch.toLowerCase()))
	);

	async function fetchIcons() {
		if (iconCatalog.length > 0) return;
		isLoadingIcons = true;
		try {
			const res = await fetch('/api/icons');
			if (res.ok) {
				iconCatalog = await res.json();
			}
		} catch (e) {
			console.error('Failed to fetch icons', e);
		} finally {
			isLoadingIcons = false;
		}
	}

	async function fetchUploads() {
		isLoadingUploads = true;
		try {
			const res = await fetch('/api/me/uploads');
			if (res.ok) {
				const data = await res.json();
				userUploads = data.uploads || [];
			}
		} catch (e) {
			console.error('Failed to fetch uploads', e);
		} finally {
			isLoadingUploads = false;
		}
	}

	async function updateGravatar() {
		if (!email) return;
		const msgBuffer = new TextEncoder().encode(email.trim().toLowerCase());
		const hashBuffer = await crypto.subtle.digest('SHA-256', msgBuffer);
		const hash = Array.from(new Uint8Array(hashBuffer)).map(b => b.toString(16).padStart(2, '0')).join('');
		gravatarUrl = `https://www.gravatar.com/avatar/${hash}?d=mp&s=400`;
	}

	function handleSelect(url: string) {
		onselect(url);
		show = false;
	}

	function close() {
		show = false;
		onclose();
	}

	$: if (show && activeTab === 'library') fetchIcons();
	$: if (show && activeTab === 'uploads') fetchUploads();
	$: if (show && activeTab === 'gravatar') updateGravatar();
</script>

<Modal bind:open={show} title="Sélectionner une image" size="xl" flush onClose={close}>
	<div class="flex flex-col h-[75dvh] sm:h-[70vh] min-h-0">
		<div class="px-3 sm:px-4 py-2 border-b border-white/5 overflow-x-auto scrollbar-hide">
			<Tabs
				{tabs}
				active={activeTab}
				onchange={(id) => (activeTab = id)}
				label="Source d'image"
			/>
		</div>

		<div class="flex-1 flex flex-col min-h-0">
			{#if activeTab === 'library'}
				<div class="p-4 border-b border-white/5">
					<FormInput
						type="text"
						bind:value={iconSearch}
						placeholder="Rechercher une icône..."
						icon="search"
						ariaLabel="Rechercher une icône"
					/>
				</div>
				<div class="flex-1 overflow-y-auto p-4 custom-scrollbar">
					{#if isLoadingIcons}
						<div class="grid grid-cols-3 sm:grid-cols-[repeat(auto-fill,minmax(100px,1fr))] gap-2.5 sm:gap-3">
							{#each Array(12) as _}
								<div class="aspect-square rounded-xl bg-white/5 animate-pulse"></div>
							{/each}
						</div>
					{:else}
						<div class="grid grid-cols-3 sm:grid-cols-[repeat(auto-fill,minmax(100px,1fr))] gap-2.5 sm:gap-3">
							{#each filteredIcons as icon}
								<button 
									onclick={() => handleSelect(icon.url || `https://cdn.plinkk.fr/plinkk-image/icons/${icon.slug}.svg`)}
									class="group aspect-square p-3 flex flex-col items-center justify-center gap-2 rounded-xl bg-slate-950/50 border border-white/5 hover:border-violet-500/50 hover:bg-white/5 transition-all"
								>
									<img 
										src={icon.url || `https://cdn.plinkk.fr/plinkk-image/icons/${icon.slug}.svg`} 
										alt={icon.displayName} 
										class="w-8 h-8 object-contain transition-transform group-hover:scale-110" 
									/>
									<span class="text-[10px] text-slate-500 group-hover:text-slate-300 transition-colors truncate w-full text-center">
										{icon.displayName}
									</span>
								</button>
							{/each}
						</div>
					{/if}
				</div>
			{:else if activeTab === 'uploads'}
				<div class="p-4 border-b border-white/5">
					<FormInput
						type="text"
						bind:value={uploadSearch}
						placeholder="Rechercher dans vos images..."
						icon="search"
						ariaLabel="Rechercher dans vos images"
					/>
				</div>
				<div class="flex-1 overflow-y-auto p-4 custom-scrollbar">
					{#if isLoadingUploads}
						<div class="grid grid-cols-2 sm:grid-cols-[repeat(auto-fill,minmax(140px,1fr))] gap-3 sm:gap-4">
							{#each Array(8) as _}
								<div class="aspect-square rounded-xl bg-white/5 animate-pulse"></div>
							{/each}
						</div>
					{:else if filteredUploads.length === 0}
						<div class="h-full flex items-center justify-center">
							<EmptyState icon="image" title="Aucune image importée." reason="accumulating" />
						</div>
					{:else}
						<div class="grid grid-cols-2 sm:grid-cols-[repeat(auto-fill,minmax(140px,1fr))] gap-3 sm:gap-4">
							{#each filteredUploads as upload}
								<button 
									onclick={() => handleSelect(upload.url)}
									class="group aspect-square p-3 flex flex-col items-center justify-center gap-2 sm:gap-3 rounded-2xl bg-slate-950 border border-white/5 hover:border-violet-500/50 hover:bg-white/5 transition-all"
								>
									<div class="w-16 h-16 sm:w-20 sm:h-20 rounded-xl overflow-hidden bg-white/5 p-2">
										<img 
											src={upload.url} 
											alt={upload.name} 
											class="w-full h-full object-contain transition-transform group-hover:scale-110" 
										/>
									</div>
									<span class="text-[11px] font-medium text-slate-400 group-hover:text-slate-200 transition-colors truncate w-full text-center">
										{upload.name}
									</span>
								</button>
							{/each}
						</div>
					{/if}
				</div>
			{:else if activeTab === 'gravatar'}
				<div class="flex-1 flex flex-col items-center justify-center p-4 sm:p-8 text-center overflow-y-auto">
					<div class="relative group mb-6">
						<div class="absolute -inset-1 bg-gradient-to-tr from-violet-600 to-amber-500 rounded-full blur opacity-25 group-hover:opacity-50 transition-opacity"></div>
						<div class="relative w-32 h-32 rounded-full border-4 border-slate-800 bg-slate-900 overflow-hidden shadow-2xl">
							{#if gravatarUrl}
								<img src={gravatarUrl} alt="Gravatar Preview" class="w-full h-full object-cover" />
							{:else}
								<div class="w-full h-full flex items-center justify-center text-slate-600">
									<svg class="w-12 h-12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
								</div>
							{/if}
						</div>
					</div>
					<h4 class="text-xl font-bold text-white mb-2">Votre image Gravatar</h4>
					<p class="text-sm text-slate-400 max-w-sm mb-8 leading-relaxed">
						Cette image est récupérée automatiquement via votre email <br/>
						<span class="text-violet-400 font-medium break-all">{email}</span>
					</p>
					<Button variant="primary" disabled={!gravatarUrl} onclick={() => handleSelect(gravatarUrl)}>
						Utiliser cette image
					</Button>
					<a 
						href="https://gravatar.com/" 
						target="_blank" 
						rel="noopener noreferrer"
						class="mt-8 text-xs text-slate-500 hover:text-slate-400 flex items-center gap-1.5 transition-colors"
					>
						Gérer mon Gravatar sur Gravatar.com
						<svg class="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 13v6a2 2 0 01-2 2H5a2 2 0 01-2-2V8a2 2 0 012-2h6M15 3h6v6M10 14L21 3"/></svg>
					</a>
				</div>
			{/if}
		</div>
	</div>
</Modal>

<style>
	.custom-scrollbar::-webkit-scrollbar {
		width: 6px;
	}
	.custom-scrollbar::-webkit-scrollbar-track {
		background: transparent;
	}
	.custom-scrollbar::-webkit-scrollbar-thumb {
		background: rgba(255, 255, 255, 0.05);
		border-radius: 10px;
	}
	.custom-scrollbar::-webkit-scrollbar-thumb:hover {
		background: rgba(255, 255, 255, 0.1);
	}
</style>

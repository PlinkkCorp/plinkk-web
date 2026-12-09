<script lang="ts">
	import { page } from '$app/stores';
	import Avatar from '@plinkk/shared/svelte/Avatar.svelte';

	export let user: any;
	export let plinkkCount: number = 0;

	$: roleName = user && user.role ? (user.role.id || user.role.name) : null;
	$: isPremiumUser = !!(user && (user.isPremium || user.isPartner || (roleName && ['ADMIN','DEVELOPER','MODERATOR'].includes(roleName))));
	$: showPremiumUi = !!(user && user.showPremiumUi !== false);

	$: isActive = (path: string) => {
		const currentPath = $page.url.pathname;
		if (path === '/') return currentPath === '/';
		return currentPath.startsWith(path);
	};

	$: displayEmail = user && (user.publicEmail || user.email);
</script>

<aside id="dashboardSidebar" class="hidden lg:flex flex-col sticky top-[76px] h-[calc(100dvh-92px)]">
	<div class="flex-1 flex flex-col bg-[#FFFFFF] dark:bg-[#16161A] border border-[#E4E4E7] dark:border-[#27272D] rounded-lg p-4 shadow-[0_1px_2px_rgba(17,17,19,0.04)] overflow-y-auto no-scrollbar">
		<!-- Profile Section -->
		<div class="flex flex-col items-center text-center mb-5 pb-5 border-b border-[#ECECEF] dark:border-[#1F1F24]">
			<div class="relative group cursor-pointer mb-3">
				<a href="/account" aria-label="Modifier la photo de profil" class="block relative h-20 w-20 rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-[#8b5cf6]">
					<Avatar {user} />
				</a>
				<a href="/account" aria-label="Modifier le profil" class="absolute bottom-0 right-0 z-10 bg-[#FFFFFF] dark:bg-[#16161A] text-[#111113] dark:text-[#FAFAFA] p-1.5 rounded-md border border-[#D4D4D8] dark:border-[#3F3F46] shadow-sm opacity-0 group-hover:opacity-100 transition-opacity hover:bg-[#F7F7F8] dark:hover:bg-[#202026]">
					<svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
						<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z"></path>
					</svg>
				</a>
			</div>
			<h3 class="font-['Plus_Jakarta_Sans','Inter',sans-serif] font-semibold text-[#111113] dark:text-[#FAFAFA] text-base tracking-tight truncate max-w-full">
				{user?.userName || user?.id || 'Utilisateur'}
			</h3>
			{#if isPremiumUser && showPremiumUi}
				<div class="mt-2 inline-flex items-center gap-1.5 rounded-md bg-[#FFFBEB] dark:bg-[#F59E0B]/12 text-[#B45309] dark:text-[#FBBF24] border border-[#FDE68A] dark:border-[#F59E0B]/28 px-2.5 py-0.5 text-xs font-semibold">
					<svg class="w-3 h-3" viewBox="0 0 24 24" fill="currentColor">
						<path d="M12 2l2.7 5.48 6.05.88-4.38 4.27 1.03 6.02L12 15.9 6.6 18.65l1.03-6.02L3.25 8.36l6.05-.88L12 2z" />
					</svg>
					Premium
				</div>
			{:else}
				<a href="/premium" class="mt-2 group inline-flex items-center gap-1.5 rounded-md bg-[#EFF6FF] dark:bg-[#3B82F6]/14 text-[#1D4ED8] dark:text-[#60A5FA] border border-[#BFDBFE] dark:border-[#3B82F6]/30 px-3 py-1 text-xs font-semibold hover:bg-[#DBEAFE] dark:hover:bg-[#3B82F6]/22 transition-colors">
					<svg class="w-3 h-3 text-[#2563EB] dark:text-[#60A5FA]" viewBox="0 0 24 24" fill="currentColor">
						<path d="M12 2l2.7 5.48 6.05.88-4.38 4.27 1.03 6.02L12 15.9 6.6 18.65l1.03-6.02L3.25 8.36l6.05-.88L12 2z" />
					</svg>
					Upgrade →
				</a>
			{/if}
			{#if displayEmail}
				<p class="text-xs text-[#71717A] mt-1.5 truncate max-w-full">{displayEmail}</p>
			{/if}
		</div>

		<!-- Navigation -->
		<nav class="flex-1 space-y-5">
			<!-- General -->
			<div class="space-y-1">
				<p class="px-3 text-xs font-semibold text-[#71717A] mb-1.5">Général</p>
				<a href="/" class="flex items-center gap-3 px-3 py-2 rounded-md border text-sm transition-colors {isActive('/') ? 'bg-[#EFF6FF] text-[#1D4ED8] border-[#BFDBFE] dark:bg-[#3B82F6]/14 dark:text-[#60A5FA] dark:border-[#3B82F6]/30' : 'border-transparent text-[#52525B] dark:text-[#A1A1AA] hover:text-[#111113] hover:bg-[#F7F7F8] dark:hover:text-[#FAFAFA] dark:hover:bg-[#202026]'}">
					<svg class="h-4.5 w-4.5 shrink-0" viewBox="0 0 20 20" fill="currentColor">
						<path d="M10 2L2 8v10a1 1 0 001 1h5V11h4v8h5a1 1 0 001-1V8l-8-6z" />
					</svg>
					<span class="font-medium">Accueil</span>
				</a>
				<a href="/stats" class="flex items-center gap-3 px-3 py-2 rounded-md border text-sm transition-colors {isActive('/stats') ? 'bg-[#EFF6FF] text-[#1D4ED8] border-[#BFDBFE] dark:bg-[#3B82F6]/14 dark:text-[#60A5FA] dark:border-[#3B82F6]/30' : 'border-transparent text-[#52525B] dark:text-[#A1A1AA] hover:text-[#111113] hover:bg-[#F7F7F8] dark:hover:text-[#FAFAFA] dark:hover:bg-[#202026]'}">
					<svg class="h-4.5 w-4.5 shrink-0" viewBox="0 0 20 20" fill="currentColor">
						<path d="M3 13h2v4H3v-4zm4-6h2v10H7V7zm4 4h2v6h-2v-6zm4-8h2v14h-2V3z" />
					</svg>
					<span class="font-medium">Statistiques</span>
				</a>
				<a href="/partners" class="flex items-center gap-3 px-3 py-2 rounded-md border text-sm transition-colors {isActive('/partners') ? 'bg-[#EFF6FF] text-[#1D4ED8] border-[#BFDBFE] dark:bg-[#3B82F6]/14 dark:text-[#60A5FA] dark:border-[#3B82F6]/30' : 'border-transparent text-[#52525B] dark:text-[#A1A1AA] hover:text-[#111113] hover:bg-[#F7F7F8] dark:hover:text-[#FAFAFA] dark:hover:bg-[#202026]'}">
					<svg class="h-4.5 w-4.5 shrink-0" viewBox="0 0 20 20" fill="currentColor">
						<path fill-rule="evenodd" d="M3 6a3 3 0 013-3h10a1 1 0 01.8 1.6L14.25 8l2.55 3.4A1 1 0 0116 13H6a1 1 0 00-1 1v3a1 1 0 11-2 0V6z" clip-rule="evenodd" />
					</svg>
					<span class="font-medium">Partenaires</span>
				</a>
			</div>

			<!-- Content -->
			<div class="space-y-1">
				<p class="px-3 text-xs font-semibold text-[#71717A] mb-1.5">Personnalisation</p>
				<a href="/edit" class="flex items-center gap-3 px-3 py-2 rounded-md border text-sm transition-colors {isActive('/edit') ? 'bg-[#EFF6FF] text-[#1D4ED8] border-[#BFDBFE] dark:bg-[#3B82F6]/14 dark:text-[#60A5FA] dark:border-[#3B82F6]/30' : 'border-transparent text-[#52525B] dark:text-[#A1A1AA] hover:text-[#111113] hover:bg-[#F7F7F8] dark:hover:text-[#FAFAFA] dark:hover:bg-[#202026]'}">
					<svg class="h-4.5 w-4.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
						<path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
						<path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
					</svg>
					<span class="font-medium">Éditeur</span>
				</a>
				<a href="/cosmetics" class="flex items-center gap-3 px-3 py-2 rounded-md border text-sm transition-colors {isActive('/cosmetics') ? 'bg-[#EFF6FF] text-[#1D4ED8] border-[#BFDBFE] dark:bg-[#3B82F6]/14 dark:text-[#60A5FA] dark:border-[#3B82F6]/30' : 'border-transparent text-[#52525B] dark:text-[#A1A1AA] hover:text-[#111113] hover:bg-[#F7F7F8] dark:hover:text-[#FAFAFA] dark:hover:bg-[#202026]'}">
					<svg class="h-4.5 w-4.5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
						<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M7 21a4 4 0 01-4-4V5a2 2 0 012-2h4a2 2 0 012 2v12a4 4 0 01-4 4zm0 0h12a2 2 0 002-2v-4a2 2 0 00-2-2h-2.343M11 7.343l1.657-1.657a2 2 0 012.828 0l2.829 2.829a2 2 0 010 2.828l-8.486 8.485M7 17h.01" />
					</svg>
					<span class="font-medium">Cosmétiques</span>
				</a>
				<a href="/themes" class="flex items-center gap-3 px-3 py-2 rounded-md border text-sm transition-colors {isActive('/themes') ? 'bg-[#EFF6FF] text-[#1D4ED8] border-[#BFDBFE] dark:bg-[#3B82F6]/14 dark:text-[#60A5FA] dark:border-[#3B82F6]/30' : 'border-transparent text-[#52525B] dark:text-[#A1A1AA] hover:text-[#111113] hover:bg-[#F7F7F8] dark:hover:text-[#FAFAFA] dark:hover:bg-[#202026]'}">
					<svg class="h-4.5 w-4.5 shrink-0" viewBox="0 0 24 24" fill="currentColor">
						<rect x="3" y="3" width="8" height="8" rx="1.5" opacity="0.95" />
						<rect x="13" y="3" width="8" height="8" rx="1.5" opacity="0.65" />
						<rect x="3" y="13" width="8" height="8" rx="1.5" opacity="0.65" />
						<rect x="13" y="13" width="8" height="8" rx="1.5" opacity="0.35" />
					</svg>
					<span class="font-medium">Thèmes</span>
				</a>
				<a href="/plinkks" class="flex items-center justify-between px-3 py-2 rounded-md border text-sm transition-colors {isActive('/plinkks') ? 'bg-[#EFF6FF] text-[#1D4ED8] border-[#BFDBFE] dark:bg-[#3B82F6]/14 dark:text-[#60A5FA] dark:border-[#3B82F6]/30' : 'border-transparent text-[#52525B] dark:text-[#A1A1AA] hover:text-[#111113] hover:bg-[#F7F7F8] dark:hover:text-[#FAFAFA] dark:hover:bg-[#202026]'}">
					<div class="flex items-center gap-3">
						<svg class="h-4.5 w-4.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
							<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"></path>
							<path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"></path>
						</svg>
						<span class="font-medium">Mes Plinkks</span>
					</div>
					{#if plinkkCount > 0}
						<span class="bg-[#F7F7F8] dark:bg-[#111114] text-[#52525B] dark:text-[#A1A1AA] tabular-nums text-[11px] font-semibold px-2 py-0.5 rounded-md border border-[#E4E4E7] dark:border-[#27272D]">
							{plinkkCount}
						</span>
					{/if}
				</a>
				<!-- Additional links can be added here -->
			</div>

			<!-- Account -->
			<div class="space-y-1">
				<p class="px-3 text-xs font-semibold text-[#71717A] mb-1.5">Compte</p>
				<a href="/account" class="flex items-center gap-3 px-3 py-2 rounded-md border text-sm transition-colors {isActive('/account') ? 'bg-[#EFF6FF] text-[#1D4ED8] border-[#BFDBFE] dark:bg-[#3B82F6]/14 dark:text-[#60A5FA] dark:border-[#3B82F6]/30' : 'border-transparent text-[#52525B] dark:text-[#A1A1AA] hover:text-[#111113] hover:bg-[#F7F7F8] dark:hover:text-[#FAFAFA] dark:hover:bg-[#202026]'}">
					<svg class="h-4.5 w-4.5 shrink-0" viewBox="0 0 20 20" fill="currentColor">
						<path d="M10 2a4 4 0 100 8 4 4 0 000-8zM2 18a8 8 0 0116 0H2z" />
					</svg>
					<span class="font-medium">Paramètres</span>
				</a>
			</div>
		</nav>
	</div>
</aside>

<style>
	.no-scrollbar::-webkit-scrollbar {
		display: none;
	}
	.no-scrollbar {
		-ms-overflow-style: none;
		scrollbar-width: none;
	}
</style>

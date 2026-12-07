<script lang="ts">
	import { onMount } from 'svelte';
	import { browser } from '$app/environment';
	import { page } from '$app/stores';
	import Avatar from '@plinkk/shared/svelte/Avatar.svelte';

	export let user: any;

	let profileMenuOpen = false;
	let mobileMenuOpen = false;
	let isDark = false;

	onMount(() => {
		if (browser) {
			isDark = document.documentElement.classList.contains('dark');
		}
	});

	function toggleTheme() {
		if (!browser) return;
		const next = isDark ? 'light' : 'dark';
		isDark = next === 'dark';
		localStorage.setItem('plinkk-theme', next);
		document.documentElement.classList.toggle('dark', isDark);
		document.documentElement.dataset.theme = next;
	}

	$: roleName = user && user.role ? (user.role.id || user.role.name) : null;
	$: isStaff = !!(roleName && ['ADMIN', 'DEVELOPER', 'MODERATOR'].includes(roleName));
	$: premiumUntil = user && user.premiumUntil ? new Date(user.premiumUntil) : null;
	$: hasActivePremium = !!(user && user.isPremium && (!premiumUntil || premiumUntil.getTime() > Date.now()));
	$: isPremiumUser = !!(user && (isStaff || user.isPartner || hasActivePremium));

	$: isActive = (path: string) => {
		const currentPath = $page.url.pathname;
		if (path === '/') return currentPath === '/';
		return currentPath.startsWith(path);
	};

	function toggleProfileMenu() {
		profileMenuOpen = !profileMenuOpen;
	}

	function toggleMobileMenu() {
		mobileMenuOpen = !mobileMenuOpen;
	}

	function closeMenus() {
		profileMenuOpen = false;
		mobileMenuOpen = false;
	}
</script>

<header class="sticky top-0 z-50 border-b border-[#E4E4E7] dark:border-[#27272D] bg-[#FFFFFF]/90 dark:bg-[#09090B]/90 backdrop-blur-md transition-colors">
	<div class="mx-auto max-w-[1600px] px-4 sm:px-6 lg:px-8">
		<div class="flex h-16 items-center justify-between gap-4">
			<div class="flex items-center gap-4 lg:gap-8 min-w-0">
				<a href="/" class="flex items-center gap-2.5 shrink-0 transition-opacity hover:opacity-80">
					<img src="https://cdn.plinkk.fr/plinkk-image/logo.svg" alt="Plinkk" class="h-8 w-8" />
					<span class="font-['Plus_Jakarta_Sans','Inter',sans-serif] text-lg font-bold tracking-tight text-[#111113] dark:text-[#FAFAFA]">Plinkk</span>
				</a>

				<nav class="hidden md:flex items-center gap-1">
					<a href="/" class="rounded-md px-3.5 py-1.5 text-sm font-medium transition-colors {isActive('/') ? 'bg-[#EFF6FF] text-[#1D4ED8] dark:bg-[#3B82F6]/14 dark:text-[#60A5FA]' : 'text-[#52525B] hover:bg-[#F1F1F4] hover:text-[#111113] dark:text-[#A1A1AA] dark:hover:bg-[#202026] dark:hover:text-[#FAFAFA]'}">Dashboard</a>
					<a href="/edit" class="rounded-md px-3.5 py-1.5 text-sm font-medium transition-colors {isActive('/edit') ? 'bg-[#EFF6FF] text-[#1D4ED8] dark:bg-[#3B82F6]/14 dark:text-[#60A5FA]' : 'text-[#52525B] hover:bg-[#F1F1F4] hover:text-[#111113] dark:text-[#A1A1AA] dark:hover:bg-[#202026] dark:hover:text-[#FAFAFA]'}">Éditeur</a>
					<a href="/stats" class="rounded-md px-3.5 py-1.5 text-sm font-medium transition-colors {isActive('/stats') ? 'bg-[#EFF6FF] text-[#1D4ED8] dark:bg-[#3B82F6]/14 dark:text-[#60A5FA]' : 'text-[#52525B] hover:bg-[#F1F1F4] hover:text-[#111113] dark:text-[#A1A1AA] dark:hover:bg-[#202026] dark:hover:text-[#FAFAFA]'}">Stats</a>
				</nav>
			</div>

			<div class="flex items-center gap-2">
				<div class="hidden md:flex items-center gap-2">
					{#if !isPremiumUser}
						<a href="/premium" class="inline-flex items-center gap-1.5 rounded-md border border-[#FDE68A] bg-[#FFFBEB] px-3 py-1.5 text-xs font-semibold text-[#B45309] transition-colors hover:bg-[#FEF3C7] dark:border-[#F59E0B]/28 dark:bg-[#F59E0B]/12 dark:text-[#FBBF24] dark:hover:bg-[#F59E0B]/20">
							<svg class="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75">
								<path d="M12 2L9 9l-7 1 5 4-2 7 7-4 7 4-2-7 5-4-7-1z" />
							</svg>
							<span>Passer Premium</span>
						</a>
					{/if}
					
					{#if isStaff}
						<a href="/admin" class="inline-flex items-center justify-center rounded-md border border-[#FECACA] bg-[#FEF2F2] px-3 py-1.5 text-xs font-semibold text-[#B91C1C] transition-colors hover:bg-[#FEE2E2] dark:border-[#EF4444]/28 dark:bg-[#EF4444]/12 dark:text-[#F87171] dark:hover:bg-[#EF4444]/20">Admin</a>
					{/if}

					<button
						type="button"
						onclick={toggleTheme}
						aria-label={isDark ? 'Passer en mode clair' : 'Passer en mode sombre'}
						title={isDark ? 'Mode clair' : 'Mode sombre'}
						class="inline-flex h-9 w-9 items-center justify-center rounded-md border border-[#E4E4E7] dark:border-[#27272D] bg-[#FFFFFF] dark:bg-[#16161A] text-[#52525B] dark:text-[#A1A1AA] transition-colors hover:bg-[#F1F1F4] hover:text-[#111113] dark:hover:bg-[#202026] dark:hover:text-[#FAFAFA] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] dark:focus-visible:ring-[#3B82F6]"
					>
						{#if isDark}
							<svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
								<circle cx="12" cy="12" r="4" />
								<path stroke-linecap="round" d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32l1.41 1.41M2 12h2m16 0h2M4.93 19.07l1.41-1.41m11.32-11.32l1.41-1.41" />
							</svg>
						{:else}
							<svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
								<path stroke-linecap="round" stroke-linejoin="round" d="M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z" />
							</svg>
						{/if}
					</button>

					<div class="relative">
						<button onclick={toggleProfileMenu} class="group flex items-center gap-2 rounded-md border border-[#E4E4E7] dark:border-[#27272D] bg-[#FFFFFF] dark:bg-[#16161A] pl-1.5 pr-2.5 py-1 shadow-[0_1px_2px_rgba(17,17,19,0.04)] transition-colors hover:bg-[#F7F7F8] hover:border-[#D4D4D8] dark:hover:bg-[#202026] dark:hover:border-[#3F3F46] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] dark:focus-visible:ring-[#3B82F6]">
							<div class="relative h-7 w-7 shrink-0">
								<Avatar {user} />
							</div>
							<span class="max-w-[100px] truncate text-sm font-medium text-[#111113] dark:text-[#FAFAFA]">
								{user?.userName || 'Moi'}
							</span>
							<svg class="h-4 w-4 text-[#71717A] transition-transform group-hover:text-[#52525B] dark:group-hover:text-[#A1A1AA]" class:rotate-180={profileMenuOpen} fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
								<path stroke-linecap="round" stroke-linejoin="round" d="M19 9l-7 7-7-7" />
							</svg>
						</button>

						{#if profileMenuOpen}
							<div class="absolute right-0 top-full mt-2 w-64 max-w-[calc(100vw-2rem)] origin-top-right rounded-lg border border-[#E4E4E7] dark:border-[#27272D] bg-[#FFFFFF] dark:bg-[#16161A] p-1.5 shadow-lg shadow-black/8 dark:shadow-black/50 animate-popup-in">
								<div class="px-3 py-2.5 flex items-center gap-3">
									<div class="relative h-9 w-9 shrink-0">
										<Avatar {user} />
									</div>
									<div class="min-w-0">
										<div class="flex items-center gap-1.5">
											<p class="truncate text-sm font-semibold text-[#111113] dark:text-[#FAFAFA]">{user?.userName}</p>
											{#if isPremiumUser}
												<span class="inline-flex items-center gap-0.5 rounded-md bg-[#FFFBEB] dark:bg-[#F59E0B]/12 text-[#B45309] dark:text-[#FBBF24] border border-[#FDE68A] dark:border-[#F59E0B]/28 px-1.5 py-0.5 text-[10px] font-semibold leading-none">Pro</span>
											{/if}
										</div>
										<p class="truncate text-xs text-[#71717A]">{user?.email}</p>
									</div>
								</div>

								<div class="h-px bg-[#ECECEF] dark:bg-[#27272D] my-1"></div>

								<a href="/" onclick={closeMenus} class="flex items-center gap-2 rounded-md px-3 py-2 text-sm text-[#52525B] dark:text-[#A1A1AA] transition-colors hover:bg-[#F7F7F8] hover:text-[#111113] dark:hover:bg-[#202026] dark:hover:text-[#FAFAFA]">
									<svg class="h-4 w-4 text-[#71717A]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
										<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
									</svg>
									Dashboard
								</a>
								<a href="/account" onclick={closeMenus} class="flex items-center gap-2 rounded-md px-3 py-2 text-sm text-[#52525B] dark:text-[#A1A1AA] transition-colors hover:bg-[#F7F7F8] hover:text-[#111113] dark:hover:bg-[#202026] dark:hover:text-[#FAFAFA]">
									<svg class="h-4 w-4 text-[#71717A]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
										<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
										<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
									</svg>
									Paramètres
								</a>
								<div class="h-px bg-[#ECECEF] dark:bg-[#27272D] my-1"></div>
								<form action="/logout" method="POST">
									<button type="submit" class="w-full flex items-center gap-2 rounded-md px-3 py-2 text-sm text-[#B91C1C] dark:text-[#F87171] transition-colors hover:bg-[#FEF2F2] dark:hover:bg-[#EF4444]/12">
										<svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
											<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
										</svg>
										Se déconnecter
									</button>
								</form>
							</div>
						{/if}
					</div>
				</div>

				<button
					type="button"
					onclick={toggleTheme}
					aria-label={isDark ? 'Passer en mode clair' : 'Passer en mode sombre'}
					class="md:hidden inline-flex h-9 w-9 items-center justify-center rounded-md border border-[#E4E4E7] dark:border-[#27272D] bg-[#FFFFFF] dark:bg-[#16161A] text-[#52525B] dark:text-[#A1A1AA] hover:bg-[#F1F1F4] hover:text-[#111113] dark:hover:bg-[#202026] dark:hover:text-[#FAFAFA] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]"
				>
					{#if isDark}
						<svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
							<circle cx="12" cy="12" r="4" />
							<path stroke-linecap="round" d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32l1.41 1.41M2 12h2m16 0h2M4.93 19.07l1.41-1.41m11.32-11.32l1.41-1.41" />
						</svg>
					{:else}
						<svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
							<path stroke-linecap="round" stroke-linejoin="round" d="M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z" />
						</svg>
					{/if}
				</button>

				<button
					type="button"
					onclick={toggleMobileMenu}
					aria-label={mobileMenuOpen ? 'Fermer le menu' : 'Ouvrir le menu'}
					aria-expanded={mobileMenuOpen}
					class="lg:hidden inline-flex items-center justify-center rounded-md p-2 text-[#52525B] dark:text-[#A1A1AA] hover:bg-[#F1F1F4] hover:text-[#111113] dark:hover:bg-[#202026] dark:hover:text-[#FAFAFA] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]"
				>
					<svg class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
						{#if mobileMenuOpen}
							<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
						{:else}
							<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6h16M4 12h16M4 18h16" />
						{/if}
					</svg>
				</button>
			</div>
		</div>
	</div>

	{#if mobileMenuOpen}
		<div class="border-t border-[#E4E4E7] dark:border-[#27272D] bg-[#FFFFFF]/95 dark:bg-[#09090B]/95 backdrop-blur-xl lg:hidden max-h-[calc(100dvh-4rem)] overflow-y-auto">
			<div class="space-y-4 px-4 py-4">
				<div class="space-y-1">
					<p class="px-3 text-xs font-semibold text-[#71717A]">Général</p>
					<a href="/" onclick={closeMenus} class="block rounded-md border px-3 py-2 text-sm font-medium transition-colors {isActive('/') ? 'border-[#BFDBFE] bg-[#EFF6FF] text-[#1D4ED8] dark:border-[#3B82F6]/30 dark:bg-[#3B82F6]/14 dark:text-[#60A5FA]' : 'border-transparent text-[#52525B] dark:text-[#A1A1AA] hover:bg-[#F1F1F4] hover:text-[#111113] dark:hover:bg-[#202026] dark:hover:text-[#FAFAFA]'}">Accueil</a>
					<a href="/stats" onclick={closeMenus} class="block rounded-md border px-3 py-2 text-sm font-medium transition-colors {isActive('/stats') ? 'border-[#BFDBFE] bg-[#EFF6FF] text-[#1D4ED8] dark:border-[#3B82F6]/30 dark:bg-[#3B82F6]/14 dark:text-[#60A5FA]' : 'border-transparent text-[#52525B] dark:text-[#A1A1AA] hover:bg-[#F1F1F4] hover:text-[#111113] dark:hover:bg-[#202026] dark:hover:text-[#FAFAFA]'}">Statistiques</a>
					<a href="/partners" onclick={closeMenus} class="block rounded-md border px-3 py-2 text-sm font-medium transition-colors {isActive('/partners') ? 'border-[#BFDBFE] bg-[#EFF6FF] text-[#1D4ED8] dark:border-[#3B82F6]/30 dark:bg-[#3B82F6]/14 dark:text-[#60A5FA]' : 'border-transparent text-[#52525B] dark:text-[#A1A1AA] hover:bg-[#F1F1F4] hover:text-[#111113] dark:hover:bg-[#202026] dark:hover:text-[#FAFAFA]'}">Partenaires</a>
				</div>
				<div class="space-y-1">
					<p class="px-3 text-xs font-semibold text-[#71717A]">Personnalisation</p>
					<a href="/edit" onclick={closeMenus} class="block rounded-md border px-3 py-2 text-sm font-medium transition-colors {isActive('/edit') ? 'border-[#BFDBFE] bg-[#EFF6FF] text-[#1D4ED8] dark:border-[#3B82F6]/30 dark:bg-[#3B82F6]/14 dark:text-[#60A5FA]' : 'border-transparent text-[#52525B] dark:text-[#A1A1AA] hover:bg-[#F1F1F4] hover:text-[#111113] dark:hover:bg-[#202026] dark:hover:text-[#FAFAFA]'}">Éditeur</a>
					<a href="/cosmetics" onclick={closeMenus} class="block rounded-md border px-3 py-2 text-sm font-medium transition-colors {isActive('/cosmetics') ? 'border-[#BFDBFE] bg-[#EFF6FF] text-[#1D4ED8] dark:border-[#3B82F6]/30 dark:bg-[#3B82F6]/14 dark:text-[#60A5FA]' : 'border-transparent text-[#52525B] dark:text-[#A1A1AA] hover:bg-[#F1F1F4] hover:text-[#111113] dark:hover:bg-[#202026] dark:hover:text-[#FAFAFA]'}">Cosmétiques</a>
					<a href="/themes" onclick={closeMenus} class="block rounded-md border px-3 py-2 text-sm font-medium transition-colors {isActive('/themes') ? 'border-[#BFDBFE] bg-[#EFF6FF] text-[#1D4ED8] dark:border-[#3B82F6]/30 dark:bg-[#3B82F6]/14 dark:text-[#60A5FA]' : 'border-transparent text-[#52525B] dark:text-[#A1A1AA] hover:bg-[#F1F1F4] hover:text-[#111113] dark:hover:bg-[#202026] dark:hover:text-[#FAFAFA]'}">Thèmes</a>
					<a href="/plinkks" onclick={closeMenus} class="block rounded-md border px-3 py-2 text-sm font-medium transition-colors {isActive('/plinkks') ? 'border-[#BFDBFE] bg-[#EFF6FF] text-[#1D4ED8] dark:border-[#3B82F6]/30 dark:bg-[#3B82F6]/14 dark:text-[#60A5FA]' : 'border-transparent text-[#52525B] dark:text-[#A1A1AA] hover:bg-[#F1F1F4] hover:text-[#111113] dark:hover:bg-[#202026] dark:hover:text-[#FAFAFA]'}">Mes Plinkks</a>
				</div>
				{#if !isPremiumUser || isStaff}
					<div class="flex flex-wrap gap-2 px-3 pt-1">
						{#if !isPremiumUser}
							<a href="/premium" onclick={closeMenus} class="inline-flex items-center gap-1.5 rounded-md border border-[#FDE68A] bg-[#FFFBEB] dark:border-[#F59E0B]/28 dark:bg-[#F59E0B]/12 px-3 py-1.5 text-xs font-semibold text-[#B45309] dark:text-[#FBBF24]">
								Passer Premium
							</a>
						{/if}
						{#if isStaff}
							<a href="/admin" onclick={closeMenus} class="inline-flex items-center justify-center rounded-md border border-[#FECACA] bg-[#FEF2F2] dark:border-[#EF4444]/28 dark:bg-[#EF4444]/12 px-3 py-1.5 text-xs font-semibold text-[#B91C1C] dark:text-[#F87171]">Admin</a>
						{/if}
					</div>
				{/if}
			</div>
			<div class="border-t border-[#E4E4E7] dark:border-[#27272D] px-4 py-4">
				<div class="flex items-center gap-3 mb-4 min-w-0">
					<div class="relative h-11 w-11 shrink-0">
						<Avatar {user} />
					</div>
					<div class="min-w-0 flex-1">
						<div class="truncate text-base font-semibold text-[#111113] dark:text-[#FAFAFA]">{user?.userName}</div>
						<div class="truncate text-sm text-[#71717A]">{user?.email}</div>
					</div>
				</div>
				<div class="space-y-1">
					<a href="/account" onclick={closeMenus} class="block rounded-md px-3 py-2 text-sm font-medium text-[#52525B] dark:text-[#A1A1AA] hover:bg-[#F1F1F4] hover:text-[#111113] dark:hover:bg-[#202026] dark:hover:text-[#FAFAFA]">Paramètres</a>
					<form action="/logout" method="POST">
						<button type="submit" class="w-full text-left block rounded-md px-3 py-2 text-sm font-medium text-[#B91C1C] dark:text-[#F87171] hover:bg-[#FEF2F2] dark:hover:bg-[#EF4444]/12">Se déconnecter</button>
					</form>
				</div>
			</div>
		</div>
	{/if}
</header>

<style>
	@media (prefers-reduced-motion: no-preference) {
		@keyframes popupIn {
			from { opacity: 0; transform: scale(0.96); }
			to { opacity: 1; transform: scale(1); }
		}
		.animate-popup-in {
			animation: popupIn 0.16s ease-out both;
		}
	}
</style>

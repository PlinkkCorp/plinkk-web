<script lang="ts">
	import { onMount } from "svelte";
	import { env } from "$env/dynamic/public";
	import Avatar from '@plinkk/shared/svelte/Avatar.svelte';

	type HeaderUser = {
		id?: string;
		userName?: string | null;
		role?: {
			id?: string | null;
			name?: string | null;
		} | null;
	};

	type NavigationItem = {
		href: string;
		label: string;
	};

	type Props = {
		user?: HeaderUser | null;
		isDashboard?: boolean;
		currentPath?: string;
	};

	let { user = null, isDashboard = false, currentPath = "" }: Props = $props();
	let menuOpen = $state(false);
	let isDark = $state(false);
	let isDash = $derived(isDashboard || currentPath.startsWith("/admin"));
	let isLogged = $derived(user !== null);
	let isStaff = $derived(
		!!user?.role &&
			["ADMIN", "DEVELOPER", "MODERATOR"].includes(user.role.id || user.role.name || "")
	);
	let dashboardUrl = env.PUBLIC_DASHBOARD_URL || "https://dash.plinkk.fr";
	let navigationItems = $derived<NavigationItem[]>(
		isDash
			? [
					{ href: "/", label: "Dashboard" },
					{ href: "/edit", label: "Éditeur" },
					{ href: "/stats", label: "Stats" },
					{ href: "/users", label: "Liste des utilisateurs" }
				]
			: [
					{ href: "/features", label: "Fonctionnalités" },
					{ href: "/about", label: "À propos" },
					{ href: "/patch-notes", label: "Patch Notes" },
					{ href: "/pricing", label: "Tarifs" },
					{ href: "/partners", label: "Partenaires" },
					{ href: "/users", label: "Utilisateurs" }
				]
	);

	function applyTheme(next: "light" | "dark") {
		isDark = next === "dark";
		document.documentElement.classList.toggle("dark", isDark);
		document.documentElement.dataset.theme = next;
		try {
			localStorage.setItem("plinkk-theme", next);
		} catch {
			// Ignore storage errors
		}
	}

	function toggleTheme() {
		applyTheme(isDark ? "light" : "dark");
	}

	onMount(() => {
		const saved = localStorage.getItem("plinkk-theme");
		const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
		const initial: "light" | "dark" =
			saved === "dark" || saved === "light" ? saved : prefersDark ? "dark" : "light";
		isDark = initial === "dark";
		document.documentElement.classList.toggle("dark", isDark);
		document.documentElement.dataset.theme = initial;
	});

	function isActive(href: string): boolean {
		if (href === "/") return currentPath === "/";
		return currentPath === href || currentPath.startsWith(`${href}/`);
	}
</script>

<header class="sticky top-0 z-50 border-b border-[#ECECEF] dark:border-[#1F1F24] bg-[#FFFFFF]/90 dark:bg-[#09090B]/90 backdrop-blur-md" id="mainHeader">
	<div class="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
		<div class="flex h-16 items-center justify-between gap-4">
			<div class="flex min-w-0 items-center gap-8">
				<a
					href="/"
					class="flex items-center gap-2.5 rounded-md focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#2563EB] dark:focus-visible:outline-[#3B82F6] transition-opacity hover:opacity-80"
				>
					<img src="https://cdn.plinkk.fr/plinkk-image/logo.svg" alt="Plinkk" class="h-7 w-7" />
					<span class="text-base font-bold tracking-tight text-[#111113] dark:text-[#FAFAFA]">Plinkk</span>
				</a>

				<nav class="hidden items-center gap-1 lg:flex" aria-label="Navigation principale">
					{#each navigationItems as item (item.href)}
						{@const active = isActive(item.href)}
						<a
							href={item.href}
							aria-current={active ? "page" : undefined}
							class="rounded-md px-3 py-1.5 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB] dark:focus-visible:outline-[#3B82F6] {active
								? 'bg-[#EFF6FF] text-[#1D4ED8] dark:bg-[#3B82F6]/14 dark:text-[#60A5FA]'
								: 'text-[#52525B] dark:text-[#A1A1AA] hover:bg-[#F7F7F8] dark:hover:bg-[#16161A] hover:text-[#111113] dark:hover:text-[#FAFAFA]'}"
						>
							{item.label}
						</a>
					{/each}
				</nav>
			</div>

			<div class="flex items-center gap-2">
				<!-- Theme Toggle (Desktop & Mobile) -->
				<button
					type="button"
					onclick={toggleTheme}
					aria-label={isDark ? "Passer en mode clair" : "Passer en mode sombre"}
					title={isDark ? "Mode clair" : "Mode sombre"}
					class="inline-flex h-9 w-9 items-center justify-center rounded-md border border-[#E2E2E6] dark:border-[#27272D] bg-[#FFFFFF] dark:bg-[#16161A] text-[#52525B] dark:text-[#A1A1AA] transition-colors hover:bg-[#F7F7F8] dark:hover:bg-[#202026] hover:text-[#111113] dark:hover:text-[#FAFAFA] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB] dark:focus-visible:outline-[#3B82F6] cursor-pointer"
				>
					{#if isDark}
						<svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
							<circle cx="12" cy="12" r="4" />
							<path stroke-linecap="round" d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32l1.41 1.41M2 12h2m16 0h2M4.93 19.07l1.41-1.41m11.32-11.32l1.41-1.41" />
						</svg>
					{:else}
						<svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
							<path stroke-linecap="round" stroke-linejoin="round" d="M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z" />
						</svg>
					{/if}
				</button>

				<div class="hidden items-center gap-2 lg:flex">
					{#if isLogged}
						{#if isStaff}
							<a
								href="{dashboardUrl}/admin"
								class="inline-flex items-center justify-center rounded-md bg-[#FEF2F2] dark:bg-[#EF4444]/12 px-3 py-1.5 text-xs font-medium text-[#B91C1C] dark:text-[#F87171] border border-[#FECACA] dark:border-[#EF4444]/28 transition-colors hover:bg-[#FEE2E2] dark:hover:bg-[#EF4444]/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB]"
							>
								Admin
							</a>
						{/if}

						<a
							href={dashboardUrl}
							class="flex items-center gap-2 rounded-md bg-[#FFFFFF] dark:bg-[#16161A] pl-1.5 pr-3 py-1 border border-[#E2E2E6] dark:border-[#27272D] transition-colors hover:bg-[#F7F7F8] dark:hover:bg-[#202026] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB]"
						>
							<div class="relative h-7 w-7 shrink-0">
								<Avatar {user} />
							</div>
							<span class="max-w-28 truncate text-sm font-medium text-[#111113] dark:text-[#FAFAFA]">
								{user?.userName || user?.id}
							</span>
						</a>
					{:else}
						<a
							href="{dashboardUrl}/login"
							class="rounded-md px-3.5 py-2 text-sm font-medium text-[#52525B] dark:text-[#A1A1AA] transition-colors hover:bg-[#F7F7F8] dark:hover:bg-[#16161A] hover:text-[#111113] dark:hover:text-[#FAFAFA] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB]"
						>
							Se connecter
						</a>
						<a
							href="{dashboardUrl}/login#signup"
							class="rounded-md bg-[#111113] dark:bg-[#FAFAFA] px-4 py-2 text-sm font-semibold text-[#FFFFFF] dark:text-[#09090B] transition-colors hover:bg-[#27272A] dark:hover:bg-[#E4E4E7] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB]"
						>
							S'inscrire
						</a>
					{/if}
				</div>

				<button
					type="button"
					class="inline-flex h-9 w-9 items-center justify-center rounded-md border border-[#E2E2E6] dark:border-[#27272D] bg-[#FFFFFF] dark:bg-[#16161A] text-[#111113] dark:text-[#FAFAFA] transition-colors hover:bg-[#F7F7F8] dark:hover:bg-[#202026] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB] lg:hidden cursor-pointer"
					aria-label={menuOpen ? "Fermer le menu" : "Ouvrir le menu"}
					aria-expanded={menuOpen}
					aria-controls="mobile-navigation"
					onclick={() => (menuOpen = !menuOpen)}
				>
					<svg class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.75" aria-hidden="true">
						{#if menuOpen}
							<path stroke-linecap="round" d="M6 6l12 12M18 6L6 18" />
						{:else}
							<path stroke-linecap="round" d="M4 7h16M4 12h16M4 17h16" />
						{/if}
					</svg>
				</button>
			</div>
		</div>
	</div>

	{#if menuOpen}
		<div id="mobile-navigation" class="border-t border-[#ECECEF] dark:border-[#1F1F24] bg-[#FFFFFF] dark:bg-[#09090B] px-4 pb-5 pt-3 lg:hidden">
			<nav class="mx-auto grid max-w-7xl gap-1" aria-label="Navigation mobile">
				{#each navigationItems as item (item.href)}
					{@const active = isActive(item.href)}
					<a
						href={item.href}
						aria-current={active ? "page" : undefined}
						class="rounded-md px-3 py-2.5 text-sm font-medium transition-colors {active
							? 'bg-[#EFF6FF] text-[#1D4ED8] dark:bg-[#3B82F6]/14 dark:text-[#60A5FA]'
							: 'text-[#52525B] dark:text-[#A1A1AA] hover:bg-[#F7F7F8] dark:hover:bg-[#16161A] hover:text-[#111113] dark:hover:text-[#FAFAFA]'}"
						onclick={() => (menuOpen = false)}
					>
						{item.label}
					</a>
				{/each}
				{#if isLogged}
					{#if isStaff}
						<a
							href="{dashboardUrl}/admin"
							class="rounded-md px-3 py-2.5 text-sm font-medium text-[#B91C1C] dark:text-[#F87171] hover:bg-[#FEF2F2] dark:hover:bg-[#EF4444]/12"
							onclick={() => (menuOpen = false)}
						>
							Administration
						</a>
					{/if}
					<div class="mt-2 truncate border-t border-[#ECECEF] dark:border-[#1F1F24] px-3 pt-3 text-sm text-[#52525B] dark:text-[#A1A1AA]">
						{user?.userName || user?.id}
					</div>
				{:else}
					<div class="mt-3 grid gap-2 border-t border-[#ECECEF] dark:border-[#1F1F24] pt-3">
						<a
							href="{dashboardUrl}/login"
							class="rounded-md border border-[#D4D4D8] dark:border-[#3F3F46] bg-[#FFFFFF] dark:bg-[#16161A] px-3 py-2.5 text-center text-sm font-medium text-[#111113] dark:text-[#FAFAFA] hover:bg-[#F7F7F8] dark:hover:bg-[#202026]"
							onclick={() => (menuOpen = false)}
						>
							Se connecter
						</a>
						<a
							href="{dashboardUrl}/login#signup"
							class="rounded-md bg-[#111113] dark:bg-[#FAFAFA] px-3 py-2.5 text-center text-sm font-semibold text-[#FFFFFF] dark:text-[#09090B] hover:bg-[#27272A] dark:hover:bg-[#E4E4E7]"
							onclick={() => (menuOpen = false)}
						>
							S'inscrire
						</a>
					</div>
				{/if}
			</nav>
		</div>
	{/if}
</header>

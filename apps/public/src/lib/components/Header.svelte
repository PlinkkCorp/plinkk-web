<script lang="ts">
	import { env } from "$env/dynamic/public";
	import Avatar from "./Avatar.svelte";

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
</script>

<header class="sticky top-0 z-50 border-b border-white/5 bg-[#0B1020]/80 backdrop-blur-md transition-all duration-300" id="mainHeader">
	<div class="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
		<div class="flex h-16 items-center justify-between gap-4">
			<div class="flex min-w-0 items-center gap-8">
				<a href="/" class="flex items-center gap-2.5 transition-opacity hover:opacity-80">
					<img src="https://cdn.plinkk.fr/plinkk-image/logo.svg" alt="Plinkk" class="h-8 w-8" />
					<span class="text-lg font-bold tracking-tight text-white">Plinkk</span>
				</a>

				<nav class="hidden items-center gap-1 lg:flex" aria-label="Navigation principale">
					{#each navigationItems as item (item.href)}
						<a
							href={item.href}
							aria-current={currentPath === item.href ? "page" : undefined}
							class="rounded-full px-3 py-1.5 text-sm font-medium text-slate-400 transition-colors hover:bg-white/5 hover:text-white"
						>
							{item.label}
						</a>
					{/each}
				</nav>
			</div>

			<div class="flex items-center gap-3">
				<div class="hidden items-center gap-3 lg:flex">
					{#if isLogged}
						{#if isStaff}
							<a href="{dashboardUrl}/admin" class="inline-flex items-center justify-center rounded-full bg-rose-500/10 px-4 py-1.5 text-sm font-medium text-rose-400 ring-1 ring-inset ring-rose-500/20 transition-colors hover:bg-rose-500/20 hover:text-rose-300">Admin</a>
						{/if}

						<div class="relative">
							<div class="group flex items-center gap-2 rounded-full bg-white/5 pl-1.5 pr-3 py-1 ring-1 ring-white/10">
								<div class="relative h-8 w-8 shrink-0">
									<Avatar {user} />
								</div>
								<span class="max-w-25 truncate text-sm font-medium text-slate-200 group-hover:text-white">
									{user?.userName || user?.id}
								</span>
							</div>
						</div>
					{:else}
						<a href="{dashboardUrl}/login" class="text-sm font-medium text-slate-300 transition-colors hover:text-white">Se connecter</a>
						<a href="{dashboardUrl}/login#signup" class="rounded-full bg-white px-4 py-2 text-sm font-semibold text-black transition-transform hover:scale-105 hover:bg-slate-200">S'inscrire</a>
					{/if}
				</div>
				<button
					type="button"
					class="inline-flex h-10 w-10 items-center justify-center rounded-lg text-slate-200 transition-colors hover:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-violet-400 lg:hidden"
					aria-label={menuOpen ? "Fermer le menu" : "Ouvrir le menu"}
					aria-expanded={menuOpen}
					aria-controls="mobile-navigation"
					onclick={() => (menuOpen = !menuOpen)}
				>
					<svg class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" aria-hidden="true">
						{#if menuOpen}
							<path stroke-linecap="round" d="M6 6l12 12M18 6L6 18" />
						{:else}
							<path stroke-linecap="round" d="M4 6h16M4 12h16M4 18h16" />
						{/if}
					</svg>
				</button>
			</div>
		</div>
	</div>

	{#if menuOpen}
		<div id="mobile-navigation" class="border-t border-white/10 bg-[#0B1020] px-4 pb-5 pt-3 lg:hidden">
			<nav class="mx-auto grid max-w-7xl gap-1" aria-label="Navigation mobile">
				{#each navigationItems as item (item.href)}
					<a
						href={item.href}
						aria-current={currentPath === item.href ? "page" : undefined}
						class="rounded-lg px-3 py-2.5 text-sm font-medium text-slate-300 transition-colors hover:bg-white/5 hover:text-white"
						onclick={() => (menuOpen = false)}
					>
						{item.label}
					</a>
				{/each}
				{#if isLogged}
					{#if isStaff}
						<a href="{dashboardUrl}/admin" class="rounded-lg px-3 py-2.5 text-sm font-medium text-rose-300 hover:bg-white/5" onclick={() => (menuOpen = false)}>Administration</a>
					{/if}
					<div class="mt-2 truncate border-t border-white/10 px-3 pt-3 text-sm text-slate-400">
						{user?.userName || user?.id}
					</div>
				{:else}
					<div class="mt-2 grid gap-2 border-t border-white/10 pt-3">
						<a href="{dashboardUrl}/login" class="rounded-lg px-3 py-2.5 text-sm font-medium text-slate-300 hover:bg-white/5" onclick={() => (menuOpen = false)}>Se connecter</a>
						<a href="{dashboardUrl}/login#signup" class="rounded-lg bg-white px-3 py-2.5 text-center text-sm font-semibold text-black" onclick={() => (menuOpen = false)}>S'inscrire</a>
					</div>
				{/if}
			</nav>
		</div>
	{/if}
</header>

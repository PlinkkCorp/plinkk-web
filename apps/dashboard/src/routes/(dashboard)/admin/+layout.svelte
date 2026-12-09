<script lang="ts">
	import { page } from '$app/stores';

	let { data, children } = $props();

	const perms = $derived(new Set(data.permissions));
	const pathname = $derived($page.url.pathname);

	interface NavItem {
		href: string;
		label: string;
		anyPerm: string[];
		exact?: boolean;
	}

	const navItems: NavItem[] = [
		{ href: '/admin', label: 'Vue générale', anyPerm: ['VIEW_ADMIN'], exact: true },
		{ href: '/admin/stats', label: 'Statistiques', anyPerm: ['VIEW_STATS'] },
		{ href: '/admin/themes', label: 'Thèmes', anyPerm: ['VIEW_ADMIN', 'MANAGE_THEMES'] },
		{ href: '/admin/bug-reports', label: 'Bug Reports', anyPerm: ['VIEW_ADMIN'] },
		{ href: '/admin/reports', label: 'Signalements', anyPerm: ['VIEW_ADMIN'] },
		{ href: '/admin/sessions', label: 'Sessions', anyPerm: ['VIEW_ADMIN'] },
		{ href: '/admin/bans', label: 'Bannissements', anyPerm: ['MANAGE_BANNED_EMAILS'] },
		{ href: '/admin/logs', label: 'Logs', anyPerm: ['VIEW_ADMIN_LOGS'] },
		{ href: '/admin/roles', label: 'Rôles', anyPerm: ['MANAGE_ROLES'] },
		{ href: '/admin/emails', label: 'Emails', anyPerm: ['SEND_EMAILS'] },
		{ href: '/admin/message', label: 'Annonces', anyPerm: ['MANAGE_ANNOUNCEMENTS'] },
		{ href: '/admin/partners', label: 'Partenaires', anyPerm: ['VIEW_ADMIN'] },
		{
			href: '/admin/patchnotes',
			label: 'Patchnotes',
			anyPerm: ['CREATE_PATCHNOTES', 'EDIT_PATCHNOTES', 'PUBLISH_PATCHNOTES', 'DELETE_PATCHNOTES']
		},
		{ href: '/admin/maintenance', label: 'Maintenance', anyPerm: ['MANAGE_MAINTENANCE'] },
		{ href: '/admin/settings', label: 'Paramètres', anyPerm: ['MANAGE_SITE_SETTINGS'] },
		{ href: '/admin/system', label: 'Système', anyPerm: ['VIEW_SYSTEM_HEALTH'] },
		{ href: '/admin/diagnostics', label: 'Diagnostics', anyPerm: ['VIEW_SYSTEM_HEALTH'] }
	];

	const visibleNav = $derived(
		navItems.filter((item) => item.anyPerm.some((p) => perms.has(p)))
	);

	function isActive(item: NavItem) {
		if (item.exact) return pathname === item.href;
		return pathname === item.href || pathname.startsWith(item.href + '/');
	}
</script>

<div class="space-y-6 min-w-0">
	<nav
		aria-label="Navigation administration"
		class="bg-slate-900/80 border border-slate-800 rounded-2xl p-2 flex items-center gap-1.5 overflow-x-auto lg:flex-wrap lg:overflow-visible no-scrollbar min-w-0 max-w-full"
	>
		{#each visibleNav as item (item.href)}
			<a
				href={item.href}
				class="px-3.5 py-2 rounded-xl text-xs sm:text-sm font-medium whitespace-nowrap shrink-0 transition-colors {isActive(item)
					? 'bg-violet-600/20 text-violet-300 border border-violet-500/30'
					: 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60 border border-transparent'}"
			>
				{item.label}
			</a>
		{/each}
	</nav>

	{@render children()}
</div>

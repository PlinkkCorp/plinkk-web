import { error, redirect } from '@sveltejs/kit';
import type { LayoutServerLoad } from './$types';
import { getUserPermissionKeys } from '$lib/permissions';

const ADMIN_PERMISSIONS = [
	'VIEW_ADMIN',
	'VIEW_STATS',
	'MANAGE_USERS',
	'MANAGE_ROLES',
	'MANAGE_THEMES',
	'MANAGE_BANNED_EMAILS',
	'VIEW_ADMIN_LOGS',
	'MANAGE_MAINTENANCE',
	'MANAGE_ANNOUNCEMENTS',
	'SEND_EMAILS',
	'MANAGE_SITE_SETTINGS',
	'VIEW_SYSTEM_HEALTH',
	'RUN_SYSTEM_TASKS',
	'CREATE_PATCHNOTES',
	'EDIT_PATCHNOTES',
	'PUBLISH_PATCHNOTES',
	'DELETE_PATCHNOTES'
];

export const load: LayoutServerLoad = async ({ locals, url }) => {
	if (!locals.user) {
		throw redirect(302, `/login?returnTo=${encodeURIComponent(url.pathname)}`);
	}

	const permSet = await getUserPermissionKeys(locals.user.id);
	const hasAnyAdmin = ADMIN_PERMISSIONS.some((p) => permSet.has(p));

	if (!hasAnyAdmin) {
		throw error(403, 'Accès refusé — permissions administrateur requises.');
	}

	return {
		permissions: Array.from(permSet)
	};
};

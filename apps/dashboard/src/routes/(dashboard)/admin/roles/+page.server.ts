import { error } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { prisma } from '@plinkk/prisma';

export const load: PageServerLoad = async ({ parent }) => {
	const { permissions } = await parent();
	if (!permissions.includes('MANAGE_ROLES')) {
		throw error(403, 'Accès refusé — permission MANAGE_ROLES requise.');
	}

	const [roles, perms] = await Promise.all([
		prisma.role.findMany({
			include: { permissions: true },
			orderBy: [{ priority: 'desc' }, { name: 'asc' }]
		}),
		prisma.permission.findMany({
			orderBy: [{ category: 'asc' }, { key: 'asc' }]
		})
	]);

	const grouped: Record<string, Array<{ key: string; description: string | null; category: string }>> = {};
	for (const p of perms) {
		grouped[p.category] = grouped[p.category] || [];
		grouped[p.category].push({ key: p.key, description: p.description, category: p.category });
	}

	return {
		roles: roles.map((r) => ({
			id: r.id,
			name: r.name,
			isStaff: !!r.isStaff,
			priority: r.priority ?? 0,
			color: r.color ?? null,
			maxPlinkks: r.maxPlinkks ?? 1,
			maxThemes: r.maxThemes ?? 0,
			maxRedirects: r.maxRedirects ?? 5,
			permissions: r.permissions.map((rp) => rp.permissionKey).filter(Boolean)
		})),
		permissionsGrouped: grouped
	};
};

import { error } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { prisma } from '@plinkk/prisma';

export const load: PageServerLoad = async ({ parent }) => {
	const { permissions } = await parent();
	if (!permissions.includes('MANAGE_ANNOUNCEMENTS')) {
		throw error(403, 'Accès refusé : permission MANAGE_ANNOUNCEMENTS requise.');
	}

	const roles = await prisma.role.findMany({
		orderBy: { priority: 'desc' },
		select: { id: true, name: true }
	});

	return { roles };
};

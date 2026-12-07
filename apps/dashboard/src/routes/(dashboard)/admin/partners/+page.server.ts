import { error } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { prisma } from '@plinkk/prisma';

export const load: PageServerLoad = async ({ parent }) => {
	const { permissions } = await parent();
	if (!permissions.includes('VIEW_ADMIN')) {
		throw error(403, 'Accès refusé : permission VIEW_ADMIN requise.');
	}

	const partners = await prisma.partner.findMany({
		include: {
			_count: {
				select: { quests: true }
			}
		},
		orderBy: { order: 'asc' }
	});

	return {
		partners: partners.map((p) => ({
			...p,
			createdAt: p.createdAt.toISOString(),
			updatedAt: p.updatedAt.toISOString()
		}))
	};
};

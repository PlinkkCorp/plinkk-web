import { redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { prisma } from '@plinkk/prisma';
import { getMaxPlinkks } from '@plinkk/shared';

export const load: PageServerLoad = async ({ locals }) => {
	if (!locals.user) {
		throw redirect(302, '/login?returnTo=/plinkks');
	}

	const pages = await prisma.plinkk.findMany({
		where: { userId: locals.user.id },
		include: { settings: true },
		orderBy: [{ isDefault: 'desc' }, { index: 'asc' }, { createdAt: 'asc' }]
	});

	const maxPages = getMaxPlinkks(locals.user);

	return {
		plinkks: pages.map((p) => ({
			id: p.id,
			slug: p.slug,
			name: p.name,
			pfp: p.settings?.profileImage ?? null,
			views: p.views,
			isDefault: p.isDefault,
			createdAt: p.createdAt.toISOString(),
			affichageEmail: p.settings?.affichageEmail ?? null
		})),
		maxPages
	};
};

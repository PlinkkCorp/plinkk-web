import type { PageServerLoad } from './$types';
import { prisma } from '@plinkk/prisma';

export const load: PageServerLoad = async ({ locals }) => {
	const user = locals.user;
	if (!user) return {}; // Hooks should handle redirect, but for safety

	const [plinkks, totalClicks, links] = await Promise.all([
		prisma.plinkk.findMany({
			where: { userId: user.id },
			select: { id: true, name: true, slug: true, isDefault: true, views: true },
			orderBy: [{ isDefault: 'desc' }, { index: 'asc' }]
		}),
		prisma.linkClickDaily.aggregate({
			where: { link: { userId: user.id } },
			_sum: { count: true }
		}),
		prisma.link.findMany({
			where: { plinkk: { userId: user.id } },
			select: {
				id: true,
				name: true,
				url: true,
				clicks: true,
				icon: true
			},
			orderBy: { clicks: 'desc' },
			take: 5
		})
	]);

	const defaultPlinkk = plinkks.find((p) => p.isDefault) ?? plinkks[0] ?? null;

	const stats = {
		views: plinkks.reduce((acc, p) => acc + (p.views || 0), 0),
		clicks: totalClicks._sum.count || 0,
		ctr: '0%'
	};

	if (stats.views > 0) {
		stats.ctr = ((stats.clicks / stats.views) * 100).toFixed(1) + '%';
	}

	return {
		plinkks,
		plinkk: defaultPlinkk,
		stats,
		links: links.map((l) => ({ ...l, text: l.name }))
	};
};

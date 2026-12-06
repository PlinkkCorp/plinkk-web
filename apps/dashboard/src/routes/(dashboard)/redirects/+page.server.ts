import { redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { prisma } from '@plinkk/prisma';
import { getMaxRedirects, countUserRedirects } from '../../../services/redirectService';

export const load: PageServerLoad = async ({ locals }) => {
	if (!locals.user) {
		throw redirect(302, '/login?returnTo=/redirects');
	}

	const userId = locals.user.id;
	const [redirects, redirectCount, totalClicks] = await Promise.all([
		prisma.redirect.findMany({
			where: { userId },
			orderBy: { createdAt: 'desc' },
			include: {
				_count: { select: { dailyStats: true } }
			}
		}),
		countUserRedirects(userId),
		prisma.redirect.aggregate({
			where: { userId },
			_sum: { clicks: true }
		})
	]);

	const maxRedirects = getMaxRedirects(locals.user);

	return {
		redirects: redirects.map((r) => ({
			...r,
			createdAt: r.createdAt.toISOString(),
			updatedAt: r.updatedAt.toISOString(),
			expiresAt: r.expiresAt ? r.expiresAt.toISOString() : null
		})),
		redirectCount,
		maxRedirects,
		totalClicks: totalClicks._sum.clicks || 0,
		frontendUrl: process.env.FRONTEND_URL || 'https://plinkk.fr'
	};
};

import { error, redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { prisma } from '@plinkk/prisma';

export const load: PageServerLoad = async ({ locals, params }) => {
	if (!locals.user) {
		throw redirect(302, `/login?returnTo=${encodeURIComponent(`/redirects/${params.id}/stats`)}`);
	}

	const redirectRow = await prisma.redirect.findUnique({
		where: { id: params.id },
		include: {
			dailyStats: {
				orderBy: { date: 'desc' },
				take: 30
			}
		}
	});

	if (!redirectRow || redirectRow.userId !== locals.user.id) {
		throw error(404, 'Redirection introuvable');
	}

	const last30Days: { date: string; count: number }[] = [];
	const today = new Date();
	for (let i = 29; i >= 0; i--) {
		const date = new Date(today);
		date.setDate(date.getDate() - i);
		const dateStr = date.toISOString().split('T')[0];
		const dayStats = redirectRow.dailyStats.find(
			(d) => d.date.toISOString().split('T')[0] === dateStr
		);
		last30Days.push({
			date: dateStr,
			count: dayStats?.count || 0
		});
	}

	return {
		redirect: {
			id: redirectRow.id,
			slug: redirectRow.slug,
			title: redirectRow.title,
			targetUrl: redirectRow.targetUrl,
			clicks: redirectRow.clicks,
			isActive: redirectRow.isActive,
			createdAt: redirectRow.createdAt.toISOString(),
			expiresAt: redirectRow.expiresAt ? redirectRow.expiresAt.toISOString() : null
		},
		chartData: last30Days,
		frontendUrl: process.env.FRONTEND_URL || 'https://plinkk.fr'
	};
};

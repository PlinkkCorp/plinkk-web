import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { prisma } from '@plinkk/prisma';
import { requireAdminApi } from '$lib/server/adminApi';

export const GET: RequestHandler = async ({ locals, url }) => {
	const auth = await requireAdminApi(locals, 'VIEW_STATS');
	if (!auth.ok) return auth.response;

	try {
		const now = new Date();
		const defaultFrom = new Date(now.getTime() - 29 * 86400_000);
		const fromParam = url.searchParams.get('from');
		const toParam = url.searchParams.get('to');

		const fromDate = fromParam ? new Date(fromParam) : defaultFrom;
		const toDate = toParam ? new Date(toParam) : now;
		if (Number.isNaN(fromDate.getTime()) || Number.isNaN(toDate.getTime())) {
			return json({ series: [] });
		}
		fromDate.setHours(0, 0, 0, 0);
		toDate.setHours(23, 59, 59, 999);

		const users = await prisma.user.findMany({
			where: { createdAt: { gte: fromDate, lte: toDate } },
			select: { createdAt: true },
			orderBy: { createdAt: 'asc' }
		});

		const counts = new Map<string, number>();
		const cursor = new Date(fromDate);
		while (cursor <= toDate) {
			counts.set(cursor.toISOString().slice(0, 10), 0);
			cursor.setDate(cursor.getDate() + 1);
		}

		for (const u of users) {
			const day = u.createdAt.toISOString().slice(0, 10);
			counts.set(day, (counts.get(day) ?? 0) + 1);
		}

		const series = Array.from(counts.entries()).map(([date, count]) => ({ date, count }));
		return json({ series });
	} catch (err) {
		console.error('Error in GET /admin/stats/users/series:', err);
		return json({ error: 'Impossible de charger la série utilisateurs' }, { status: 500 });
	}
};

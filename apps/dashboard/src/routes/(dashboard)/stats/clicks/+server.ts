import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { prisma } from '@plinkk/prisma';

export const GET: RequestHandler = async ({ locals, url }) => {
	if (!locals.user) return json({ error: 'Non authentifié' }, { status: 401 });

	const fromParam = url.searchParams.get('from');
	const toParam = url.searchParams.get('to');

	const fromDate = fromParam ? new Date(fromParam) : new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
	const toDate = toParam ? new Date(toParam) : new Date();

	const rows = await prisma.linkClickDaily.findMany({
		where: {
			link: { userId: locals.user.id },
			date: { gte: fromDate, lte: toDate }
		},
		orderBy: { date: 'asc' }
	});

	const byDay = new Map<string, number>();
	for (const row of rows) {
		const dayKey = row.date.toISOString().slice(0, 10);
		byDay.set(dayKey, (byDay.get(dayKey) ?? 0) + row.count);
	}

	return json({
		series: Array.from(byDay.entries()).map(([date, count]) => ({ date, count }))
	});
};

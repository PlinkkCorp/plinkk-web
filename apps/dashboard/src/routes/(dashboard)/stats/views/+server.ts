import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { prisma } from '@plinkk/prisma';

export const GET: RequestHandler = async ({ locals, url }) => {
	if (!locals.user) return json({ error: 'Non authentifié' }, { status: 401 });

	const fromParam = url.searchParams.get('from');
	const toParam = url.searchParams.get('to');
	const plinkkId = url.searchParams.get('plinkkId');

	const fromDate = fromParam ? new Date(fromParam) : new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
	const toDate = toParam ? new Date(toParam) : new Date();

	if (plinkkId) {
		const plinkk = await prisma.plinkk.findFirst({
			where: { id: plinkkId, userId: locals.user.id },
			select: { id: true }
		});
		if (!plinkk) return json({ error: 'Plinkk introuvable' }, { status: 404 });

		const rows = await prisma.plinkkViewDaily.findMany({
			where: {
				plinkkId: plinkk.id,
				date: { gte: fromDate, lte: toDate }
			},
			orderBy: { date: 'asc' }
		});

		return json({
			series: rows.map((r) => ({
				date: r.date.toISOString().slice(0, 10),
				count: r.count
			}))
		});
	}

	const rows = await prisma.userViewDaily.findMany({
		where: {
			userId: locals.user.id,
			date: { gte: fromDate, lte: toDate }
		},
		orderBy: { date: 'asc' }
	});

	return json({
		series: rows.map((r) => ({
			date: r.date.toISOString().slice(0, 10),
			count: r.count
		}))
	});
};

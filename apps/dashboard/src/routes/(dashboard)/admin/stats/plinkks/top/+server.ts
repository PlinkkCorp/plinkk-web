import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { prisma } from '@plinkk/prisma';
import { requireAdminApi } from '$lib/server/adminApi';

export const GET: RequestHandler = async ({ locals, url }) => {
	const auth = await requireAdminApi(locals, 'VIEW_STATS');
	if (!auth.ok) return auth.response;

	try {
		const limit = Math.min(100, Math.max(1, parseInt(url.searchParams.get('limit') ?? '15', 10) || 15));
		const page = Math.max(1, parseInt(url.searchParams.get('page') ?? '1', 10) || 1);
		const order = url.searchParams.get('order') === 'asc' ? 'asc' : 'desc';

		const items = await prisma.plinkk.findMany({
			orderBy: { views: order },
			skip: (page - 1) * limit,
			take: limit,
			select: {
				id: true,
				name: true,
				slug: true,
				views: true,
				user: { select: { userName: true } }
			}
		});

		return json({ items });
	} catch (err) {
		console.error('Error in GET /admin/stats/plinkks/top:', err);
		return json({ error: 'Impossible de charger le top Plinkks' }, { status: 500 });
	}
};

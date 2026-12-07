import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { prisma } from '@plinkk/prisma';
import { requireAdminApi } from '$lib/server/adminApi';

export const GET: RequestHandler = async ({ locals }) => {
	const auth = await requireAdminApi(locals, 'VIEW_STATS');
	if (!auth.ok) return auth.response;

	try {
		const now = new Date();
		const active = await prisma.user.count({
			where: {
				isPremium: true,
				OR: [{ premiumUntil: null }, { premiumUntil: { gt: now } }]
			}
		});
		return json({ active });
	} catch (err) {
		console.error('Error in GET /admin/stats/premium/summary:', err);
		return json({ error: 'Impossible de charger les stats premium' }, { status: 500 });
	}
};

import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { prisma } from '@plinkk/prisma';
import { requireAdminApi } from '$lib/server/adminApi';

export const GET: RequestHandler = async ({ locals }) => {
	const auth = await requireAdminApi(locals, 'VIEW_STATS');
	if (!auth.ok) return auth.response;

	try {
		const total = await prisma.plinkk.count();
		return json({ total });
	} catch (err) {
		console.error('Error in GET /admin/stats/plinkks/total:', err);
		return json({ error: 'Impossible de charger le total des Plinkks' }, { status: 500 });
	}
};

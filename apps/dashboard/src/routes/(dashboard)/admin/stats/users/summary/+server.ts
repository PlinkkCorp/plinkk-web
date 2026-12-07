import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { prisma } from '@plinkk/prisma';
import { requireAdminApi } from '$lib/server/adminApi';

export const GET: RequestHandler = async ({ locals, url }) => {
	const auth = await requireAdminApi(locals, 'VIEW_STATS');
	if (!auth.ok) return auth.response;

	try {
		const fromStr = url.searchParams.get('from');
		const toStr = url.searchParams.get('to');
		const fromDate = fromStr ? new Date(fromStr) : null;
		const toDate = toStr ? new Date(toStr) : null;
		if (toDate && !Number.isNaN(toDate.getTime())) {
			toDate.setHours(23, 59, 59, 999);
		}

		const rangeWhere: { createdAt?: { gte?: Date; lte?: Date } } = {};
		if (
			(fromDate && !Number.isNaN(fromDate.getTime())) ||
			(toDate && !Number.isNaN(toDate.getTime()))
		) {
			rangeWhere.createdAt = {};
			if (fromDate && !Number.isNaN(fromDate.getTime())) rangeWhere.createdAt.gte = fromDate;
			if (toDate && !Number.isNaN(toDate.getTime())) rangeWhere.createdAt.lte = toDate;
		}

		const [total, newInRange] = await Promise.all([
			prisma.user.count(),
			prisma.user.count({ where: rangeWhere })
		]);

		return json({ total, newInRange });
	} catch (err) {
		console.error('Error in GET /admin/stats/users/summary:', err);
		return json({ error: 'Impossible de charger les stats utilisateurs' }, { status: 500 });
	}
};

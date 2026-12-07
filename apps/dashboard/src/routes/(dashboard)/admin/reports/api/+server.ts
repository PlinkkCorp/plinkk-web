import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { Prisma, prisma } from '@plinkk/prisma';
import { requireAdminApi } from '$lib/server/adminApi';

export const GET: RequestHandler = async ({ locals, url }) => {
	const auth = await requireAdminApi(locals, 'VIEW_ADMIN');
	if (!auth.ok) return auth.response;

	try {
		const page = Math.max(1, parseInt(url.searchParams.get('page') ?? '1', 10) || 1);
		const limit = Math.min(100, Math.max(1, parseInt(url.searchParams.get('limit') ?? '20', 10) || 20));
		const status = url.searchParams.get('status')?.trim();
		const sortOrder: Prisma.SortOrder = url.searchParams.get('sort') === 'asc' ? 'asc' : 'desc';

		const where: Prisma.ReportWhereInput = {};
		if (status && status !== 'ALL') {
			where.status = status;
		}

		const [total, reports] = await Promise.all([
			prisma.report.count({ where }),
			prisma.report.findMany({
				where,
				orderBy: { createdAt: sortOrder },
				skip: (page - 1) * limit,
				take: limit,
				include: {
					reporter: { select: { id: true, userName: true, image: true } },
					reportedUser: { select: { id: true, userName: true, image: true } },
					reportedPlinkk: { select: { id: true, name: true, slug: true } }
				}
			})
		]);

		return json({
			reports: reports.map((r) => ({
				...r,
				createdAt: r.createdAt.toISOString(),
				updatedAt: r.updatedAt.toISOString()
			})),
			total
		});
	} catch (err) {
		console.error('Error in GET /admin/reports/api:', err);
		return json({ error: 'Impossible de charger les signalements' }, { status: 500 });
	}
};

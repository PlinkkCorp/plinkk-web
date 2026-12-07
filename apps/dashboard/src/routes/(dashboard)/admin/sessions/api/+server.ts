import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { Prisma, prisma } from '@plinkk/prisma';
import { requireAdminApi } from '$lib/server/adminApi';
import { SESSION_COOKIE_NAME } from '$lib/server/auth';

export const GET: RequestHandler = async ({ locals, url, cookies }) => {
	const auth = await requireAdminApi(locals, 'VIEW_ADMIN');
	if (!auth.ok) return auth.response;

	try {
		const page = Math.max(1, parseInt(url.searchParams.get('page') ?? '1', 10) || 1);
		const limit = Math.min(100, Math.max(1, parseInt(url.searchParams.get('limit') ?? '20', 10) || 20));
		const search = url.searchParams.get('search')?.trim();
		const sortOrder: Prisma.SortOrder = url.searchParams.get('sort') === 'asc' ? 'asc' : 'desc';

		const where: Prisma.SessionWhereInput = {
			expiresAt: { gt: new Date() }
		};
		if (search) {
			where.OR = [
				{ ip: { contains: search, mode: 'insensitive' } },
				{ userAgent: { contains: search, mode: 'insensitive' } },
				{ user: { userName: { contains: search, mode: 'insensitive' } } },
				{ user: { email: { contains: search, mode: 'insensitive' } } }
			];
		}

		const [total, sessions] = await Promise.all([
			prisma.session.count({ where }),
			prisma.session.findMany({
				where,
				orderBy: { lastActiveAt: sortOrder },
				skip: (page - 1) * limit,
				take: limit,
				include: {
					user: {
						select: { id: true, userName: true, email: true, image: true, role: { select: { name: true } } }
					}
				}
			})
		]);

		return json({
			sessions: sessions.map((s) => ({
				...s,
				createdAt: s.createdAt.toISOString(),
				expiresAt: s.expiresAt.toISOString(),
				lastActiveAt: s.lastActiveAt ? s.lastActiveAt.toISOString() : null
			})),
			total,
			currentSessionId: cookies.get(SESSION_COOKIE_NAME) || null
		});
	} catch (err) {
		console.error('Error in GET /admin/sessions/api:', err);
		return json({ error: 'Impossible de charger les sessions' }, { status: 500 });
	}
};

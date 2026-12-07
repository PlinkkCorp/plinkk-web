import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { Prisma, prisma } from '@plinkk/prisma';
import { requireAdminApi } from '$lib/server/adminApi';

export const GET: RequestHandler = async ({ locals, url }) => {
	const auth = await requireAdminApi(locals, 'VIEW_ADMIN_LOGS');
	if (!auth.ok) return auth.response;

	try {
		const page = Math.max(1, parseInt(url.searchParams.get('page') ?? '1', 10) || 1);
		const limit = Math.min(200, Math.max(1, parseInt(url.searchParams.get('limit') ?? '50', 10) || 50));
		const skip = (page - 1) * limit;
		const sortOrder: Prisma.SortOrder = url.searchParams.get('sort') === 'asc' ? 'asc' : 'desc';

		const where: Prisma.UserLogWhereInput = {};
		const adminId = url.searchParams.get('adminId')?.trim();
		const targetId = url.searchParams.get('targetId')?.trim();
		const action = url.searchParams.get('action')?.trim();
		const from = url.searchParams.get('from');
		const to = url.searchParams.get('to');

		if (adminId) where.userId = adminId;
		if (targetId) where.targetId = targetId;
		if (action) where.action = { contains: action, mode: 'insensitive' };

		if (from || to) {
			const dateFilter: Prisma.DateTimeFilter<'UserLog'> = {};
			if (from) {
				const d = new Date(from);
				if (!Number.isNaN(d.getTime())) dateFilter.gte = d;
			}
			if (to) {
				const d = new Date(to);
				if (!Number.isNaN(d.getTime())) dateFilter.lte = d;
			}
			if (Object.keys(dateFilter).length > 0) where.createdAt = dateFilter;
		}

		const [total, logs] = await Promise.all([
			prisma.userLog.count({ where }),
			prisma.userLog.findMany({
				where,
				orderBy: { createdAt: sortOrder },
				skip,
				take: limit
			})
		]);

		const userIds = [...new Set(logs.map((l) => l.userId).filter(Boolean))];
		const targetIds = [...new Set(logs.map((l) => l.targetId).filter((v): v is string => Boolean(v)))];

		const [users, targetUsers] = await Promise.all([
			userIds.length
				? prisma.user.findMany({
						where: { id: { in: userIds } },
						select: { id: true, userName: true, image: true }
					})
				: Promise.resolve([]),
			targetIds.length
				? prisma.user.findMany({
						where: { id: { in: targetIds } },
						select: { id: true, userName: true, email: true, image: true }
					})
				: Promise.resolve([])
		]);

		const userMap = new Map(users.map((u) => [u.id, u]));
		const targetMap = new Map(targetUsers.map((u) => [u.id, u]));

		const enriched = logs.map((l) => {
			const user = userMap.get(l.userId);
			const targetUser = l.targetId ? targetMap.get(l.targetId) : null;
			return {
				...l,
				createdAt: l.createdAt.toISOString(),
				userName: user?.userName || l.userId,
				userImage: user?.image || null,
				targetUser: targetUser
					? {
							id: targetUser.id,
							userName: targetUser.userName,
							email: targetUser.email,
							image: targetUser.image
						}
					: null
			};
		});

		return json({ logs: enriched, total });
	} catch (err) {
		console.error('Error in GET /admin/logs/user-api:', err);
		return json({ error: 'Impossible de charger les logs utilisateurs' }, { status: 500 });
	}
};

import { json, redirect } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { prisma } from '@plinkk/prisma';
import { requireAdminApi } from '$lib/server/adminApi';
import { logDetailedAdminAction } from '$lib/adminLogger';

export const GET: RequestHandler = async ({ locals, params, url, request }) => {
	const auth = await requireAdminApi(locals, ['VIEW_ADMIN', 'MANAGE_USERS']);
	if (!auth.ok) return auth.response;

	const { id } = params;
	const isModal = url.searchParams.get('modal') === 'true';
	const acceptsJson = request.headers.get('accept')?.includes('application/json');

	if (!isModal && !acceptsJson) {
		throw redirect(302, `/admin?openUser=${encodeURIComponent(id)}`);
	}

	try {
		const user = await prisma.user.findUnique({
			where: { id },
			select: {
				id: true,
				userName: true,
				email: true,
				publicEmail: true,
				name: true,
				emailVerified: true,
				image: true,
				lastLogin: true,
				createdAt: true,
				updatedAt: true,
				roleId: true,
				isPublic: true,
				views: true,
				isVerified: true,
				isPartner: true,
				isPremium: true,
				premiumUntil: true,
				premiumSource: true,
				twoFactorEnabled: true,
				mustChangePassword: true,
				hasPassword: true,
				extraPlinkks: true,
				extraRedirects: true,
				extraQrCodes: true,
				plinkkGems: true,
				onboardingCompleted: true,
				role: true,
				cosmetics: true,
				_count: {
					select: { sessions: true, plinkks: true, links: true }
				}
			}
		});

		if (!user) {
			return json({ error: 'Utilisateur introuvable' }, { status: 404 });
		}

		const [rankCount, plinkks, links, redirects, linkClicksAgg, redirectClicksAgg, banInfo, roles] =
			await Promise.all([
				prisma.user.count({ where: { createdAt: { lt: user.createdAt } } }),
				prisma.plinkk.findMany({
					where: { userId: user.id },
					include: { settings: true },
					orderBy: { isDefault: 'desc' }
				}),
				prisma.link.findMany({ where: { userId: user.id }, orderBy: { index: 'asc' } }),
				prisma.redirect.findMany({ where: { userId: user.id }, orderBy: { createdAt: 'desc' } }),
				prisma.link.aggregate({ where: { userId: user.id }, _sum: { clicks: true } }),
				prisma.redirect.aggregate({ where: { userId: user.id }, _sum: { clicks: true } }),
				prisma.bannedEmail.findFirst({
					where: { email: user.email, revoquedAt: null },
					orderBy: { createdAt: 'desc' }
				}),
				prisma.role.findMany({ orderBy: { priority: 'desc' } })
			]);

		const totalViews = plinkks.reduce((acc, p) => acc + (p.views || 0), 0);
		const totalLinkClicks = (linkClicksAgg._sum.clicks || 0) + (redirectClicksAgg._sum.clicks || 0);
		const ctr = totalViews > 0 ? ((totalLinkClicks / totalViews) * 100).toFixed(2) + '%' : '0%';

		return json({
			targetUser: {
				...user,
				createdAt: user.createdAt.toISOString(),
				updatedAt: user.updatedAt.toISOString(),
				premiumUntil: user.premiumUntil ? user.premiumUntil.toISOString() : null
			},
			stats: {
				rank: rankCount + 1,
				sessionCount: user._count.sessions,
				totalViews,
				totalLinkClicks,
				ctr,
				plinkkCount: user._count.plinkks
			},
			plinkks: plinkks.map(({ passwordHash, ...p }) => ({
				...p,
				hasPassword: Boolean(passwordHash)
			})),
			links,
			redirects,
			banInfo: banInfo
				? {
						...banInfo,
						createdAt: banInfo.createdAt.toISOString(),
						revoquedAt: banInfo.revoquedAt ? banInfo.revoquedAt.toISOString() : null
					}
				: null,
			roles,
			publicPath: process.env.FRONTEND_URL || 'https://plinkk.fr'
		});
	} catch (err) {
		console.error('Error in GET /admin/users/[id]:', err);
		return json({ error: 'Impossible de charger les détails utilisateur' }, { status: 500 });
	}
};

export const DELETE: RequestHandler = async ({ locals, params, getClientAddress }) => {
	const auth = await requireAdminApi(locals, 'MANAGE_USERS');
	if (!auth.ok) return auth.response;

	const { id } = params;
	if (id === auth.user.id) {
		return json({ error: 'Vous ne pouvez pas supprimer votre propre compte' }, { status: 400 });
	}

	try {
		const target = await prisma.user.findUnique({
			where: { id },
			select: { id: true, email: true, userName: true }
		});
		if (!target) {
			return json({ error: 'Utilisateur introuvable' }, { status: 404 });
		}

		await prisma.user.delete({ where: { id } });
		await logDetailedAdminAction(
			auth.user.id,
			'DELETE_USER',
			id,
			{ email: target.email, userName: target.userName },
			{},
			getClientAddress()
		).catch(() => {});

		return json({ success: true });
	} catch (err) {
		console.error('Error in DELETE /admin/users/[id]:', err);
		return json({ error: 'Impossible de supprimer cet utilisateur' }, { status: 500 });
	}
};

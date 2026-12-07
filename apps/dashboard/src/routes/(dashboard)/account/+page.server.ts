import { redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { prisma } from '@plinkk/prisma';

export const load: PageServerLoad = async ({ locals }) => {
	if (!locals.user) {
		throw redirect(302, '/login?returnTo=/account');
	}

	const userInfo = await prisma.user.findUnique({
		where: { id: locals.user.id },
		include: { cosmetics: true, role: true }
	});

	if (!userInfo) {
		throw redirect(302, '/login?returnTo=/account');
	}

	const [pages, connections, rank, sessionCount, linkClicksAgg, redirectClicksAgg] =
		await Promise.all([
			prisma.plinkk.findMany({
				where: { userId: userInfo.id },
				select: {
					id: true,
					name: true,
					slug: true,
					isDefault: true,
					index: true,
					createdAt: true,
					views: true,
					isPublic: true
				},
				orderBy: [{ isDefault: 'desc' }, { index: 'asc' }, { createdAt: 'asc' }]
			}),
			prisma.connection.findMany({
				where: { userId: userInfo.id },
				select: { provider: true, createdAt: true, name: true, email: true }
			}),
			prisma.user.count({ where: { createdAt: { lt: userInfo.createdAt } } }).then((c) => c + 1),
			prisma.session.count({ where: { userId: userInfo.id } }),
			prisma.link.aggregate({ where: { userId: userInfo.id }, _sum: { clicks: true } }),
			prisma.redirect.aggregate({ where: { userId: userInfo.id }, _sum: { clicks: true } })
		]);

	const totalViews = pages.reduce((acc, p) => acc + (p.views || 0), 0);
	const totalLinkClicks = linkClicksAgg._sum.clicks || 0;
	const totalRedirectClicks = redirectClicksAgg._sum.clicks || 0;

	const stats = {
		rank,
		sessionCount,
		totalViews,
		totalLinkClicks,
		totalRedirectClicks,
		ctr: totalViews > 0 ? ((totalLinkClicks / totalViews) * 100).toFixed(2) : '0.00'
	};

	const defaultPlinkk = pages.find((p) => p.isDefault) ?? pages[0] ?? null;
	const publicPath = defaultPlinkk?.slug || userInfo.id;

	return {
		accountUser: {
			id: userInfo.id,
			userName: userInfo.userName,
			email: userInfo.email,
			publicEmail: userInfo.publicEmail,
			emailVerified: userInfo.emailVerified,
			image: userInfo.image,
			hasPassword: userInfo.hasPassword,
			twoFactorEnabled: userInfo.twoFactorEnabled,
			isPremium: userInfo.isPremium,
			isPartner: userInfo.isPartner,
			premiumUntil: userInfo.premiumUntil ? userInfo.premiumUntil.toISOString() : null,
			showPremiumUi: userInfo.showPremiumUi,
			apiKey: userInfo.apiKey,
			createdAt: userInfo.createdAt.toISOString(),
			role: userInfo.role
		},
		isEmailPublic: Boolean(userInfo.publicEmail),
		publicPath,
		pages: pages.map((p) => ({
			...p,
			createdAt: p.createdAt.toISOString()
		})),
		connections: connections.map((c) => ({
			...c,
			createdAt: c.createdAt.toISOString()
		})),
		googleClientId: process.env.GOOGLE_OAUTH2_ID || process.env.ID_CLIENT || '',
		stats
	};
};

import { redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { prisma } from '@plinkk/prisma';
import { affiliateService, verifyRolePartner, verifyRoleIsStaff } from '@plinkk/shared';

export const load: PageServerLoad = async ({ locals }) => {
	if (!locals.user) {
		throw redirect(302, '/login?returnTo=/partnership');
	}

	if (!verifyRolePartner(locals.user.role)) {
		throw redirect(302, '/');
	}

	const affiliateLinks = await affiliateService.getUserLinks(locals.user.id);
	const linksWithStats = await Promise.all(
		affiliateLinks.map(async (link) => {
			const stats = await affiliateService.getLinkStats(link.id);
			return {
				...link,
				createdAt: link.createdAt.toISOString(),
				updatedAt: link.updatedAt.toISOString(),
				stats: stats.map((s) => ({
					...s,
					date: typeof s.date === 'string' ? s.date : new Date(s.date as unknown as string | number | Date).toISOString().split('T')[0]
				}))
			};
		})
	);

	let partnerInfo: {
		partner: { id: string; name: string };
		stats: { views: number; clicks: number };
		quests: Array<{ id: string; title: string; gemsAwarded: number }>;
	} | null = null;

	try {
		const partner = await prisma.partner.findUnique({ where: { userId: locals.user.id } });
		if (partner) {
			const agg = await prisma.partnerStatDaily.groupBy({
				by: ['partnerId'],
				where: { partnerId: partner.id },
				_sum: { views: true, clicks: true }
			});
			const sums = agg[0]?._sum || { views: 0, clicks: 0 };

			const quests = await prisma.partnerQuest.findMany({
				where: { partnerId: partner.id },
				select: { id: true, title: true }
			});
			const questIds = quests.map((q) => q.id);
			const gemsAgg =
				questIds.length > 0
					? await prisma.userQuest.groupBy({
							by: ['partnerQuestId'],
							where: { partnerQuestId: { in: questIds } },
							_sum: { gemsRewarded: true }
						})
					: [];

			const gemsPerQuest = new Map<string, number>();
			gemsAgg.forEach((g) => gemsPerQuest.set(g.partnerQuestId, g._sum.gemsRewarded || 0));

			partnerInfo = {
				partner: { id: partner.id, name: partner.name },
				stats: { views: sums.views || 0, clicks: sums.clicks || 0 },
				quests: quests.map((q) => ({ ...q, gemsAwarded: gemsPerQuest.get(q.id) || 0 }))
			};
		}
	} catch {
		// ignore optional partner lookup failure
	}

	return {
		affiliateLinks: linksWithStats,
		partnerInfo,
		isStaff: verifyRoleIsStaff(locals.user.role),
		publicUrl: process.env.PUBLIC_URL || process.env.FRONTEND_URL || 'https://plinkk.fr'
	};
};

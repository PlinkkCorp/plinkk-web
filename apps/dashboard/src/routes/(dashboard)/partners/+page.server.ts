import { redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { prisma } from '@plinkk/prisma';

export const load: PageServerLoad = async ({ locals }) => {
	if (!locals.user) {
		throw redirect(302, '/login?returnTo=/partners');
	}

	const [partners, completed] = await Promise.all([
		prisma.partner.findMany({
			include: { quests: true, _count: { select: { quests: true } } },
			orderBy: { order: 'asc' }
		}),
		prisma.userQuest.findMany({
			where: { userId: locals.user.id },
			select: { partnerQuestId: true }
		})
	]);

	return {
		partners: partners.map((p) => ({
			...p,
			createdAt: p.createdAt.toISOString(),
			updatedAt: p.updatedAt.toISOString(),
			quests: p.quests.map((q) => ({
				...q,
				createdAt: q.createdAt.toISOString(),
				updatedAt: q.updatedAt.toISOString()
			}))
		})),
		userQuests: completed.map((uq) => uq.partnerQuestId),
		cdnUrl: process.env.CDN_URL || ''
	};
};

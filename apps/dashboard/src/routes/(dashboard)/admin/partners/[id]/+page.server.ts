import { error, redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { prisma } from '@plinkk/prisma';

export const load: PageServerLoad = async ({ parent, params }) => {
	const { permissions } = await parent();
	if (!permissions.includes('VIEW_ADMIN')) {
		throw error(403, 'Accès refusé : permission VIEW_ADMIN requise.');
	}

	const partner = await prisma.partner.findUnique({
		where: { id: params.id },
		include: { quests: { orderBy: { createdAt: 'desc' } } }
	});

	if (!partner) {
		throw redirect(302, '/admin/partners');
	}

	let linkedUser = null;
	if (partner.userId) {
		linkedUser = await prisma.user.findUnique({
			where: { id: partner.userId },
			include: { affiliateLinks: true }
		});
	} else {
		linkedUser = await prisma.user.findFirst({
			where: { name: partner.name, role: { name: 'PARTNER' } },
			include: { affiliateLinks: true }
		});
	}

	const partnerUsers = await prisma.user.findMany({
		where: { role: { name: 'PARTNER' } },
		select: { id: true, name: true, email: true }
	});

	return {
		partner: {
			...partner,
			createdAt: partner.createdAt.toISOString(),
			updatedAt: partner.updatedAt.toISOString(),
			quests: partner.quests.map((q) => ({
				...q,
				createdAt: q.createdAt.toISOString(),
				updatedAt: q.updatedAt.toISOString()
			}))
		},
		linkedUser: linkedUser
			? {
					id: linkedUser.id,
					name: linkedUser.name,
					userName: linkedUser.userName,
					email: linkedUser.email,
					affiliateLinks: linkedUser.affiliateLinks.map((l) => ({
						...l,
						createdAt: l.createdAt.toISOString(),
						updatedAt: l.updatedAt.toISOString()
					}))
				}
			: null,
		partnerUsers
	};
};

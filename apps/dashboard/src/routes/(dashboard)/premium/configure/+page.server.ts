import { redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { prisma } from '@plinkk/prisma';

export const load: PageServerLoad = async ({ locals }) => {
	if (!locals.user) {
		throw redirect(302, '/login?returnTo=/premium/configure');
	}

	const user = await prisma.user.findUnique({
		where: { id: locals.user.id },
		select: {
			isPremium: true,
			premiumSource: true,
			premiumUntil: true,
			extraPlinkks: true,
			extraRedirects: true,
			extraQrCodes: true
		}
	});

	return {
		subscription: {
			isPremium: Boolean(user?.isPremium),
			premiumSource: user?.premiumSource || null,
			premiumUntil: user?.premiumUntil ? user.premiumUntil.toISOString() : null,
			extraPlinkks: user?.extraPlinkks || 0,
			extraRedirects: user?.extraRedirects || 0,
			extraQrCodes: user?.extraQrCodes || 0
		}
	};
};

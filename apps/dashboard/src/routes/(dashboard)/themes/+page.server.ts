import { redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { prisma } from '@plinkk/prisma';

export const load: PageServerLoad = async ({ locals }) => {
	if (!locals.user) {
		throw redirect(302, '/login?returnTo=/themes');
	}

	const myThemes = await prisma.theme.findMany({
		where: { authorId: locals.user.id },
		orderBy: { updatedAt: 'desc' },
		select: {
			id: true,
			name: true,
			description: true,
			status: true,
			updatedAt: true,
			data: true,
			pendingUpdate: true,
			pendingUpdateAt: true,
			pendingUpdateMessage: true,
			isPrivate: true
		}
	});

	return {
		myThemes: myThemes.map((t) => ({
			...t,
			updatedAt: t.updatedAt.toISOString(),
			pendingUpdateAt: t.pendingUpdateAt ? t.pendingUpdateAt.toISOString() : null
		})),
		selectedCustomThemeId: locals.user.selectedCustomThemeId || null
	};
};

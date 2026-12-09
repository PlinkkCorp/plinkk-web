import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { prisma } from '@plinkk/prisma';

export const POST: RequestHandler = async ({ locals }) => {
	if (!locals.user) return json({ error: 'Non authentifié' }, { status: 401 });

	const announcements = await prisma.announcement.findMany({
		select: { id: true }
	});

	if (announcements.length > 0) {
		await prisma.inboxRead.createMany({
			data: announcements.map((a) => ({
				userId: locals.user!.id,
				itemType: 'announcement',
				itemId: a.id
			})),
			skipDuplicates: true
		});
	}

	return json({ success: true });
};

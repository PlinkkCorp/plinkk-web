import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { prisma } from '@plinkk/prisma';
import { z } from 'zod';

const readSchema = z.object({
	itemType: z.string().min(1).max(32).default('announcement')
});

export const POST: RequestHandler = async ({ locals, params, request }) => {
	if (!locals.user) return json({ error: 'Non authentifié' }, { status: 401 });

	const body = await request.json().catch(() => ({}));
	const parsed = readSchema.safeParse(body);
	const itemType = parsed.success ? parsed.data.itemType : 'announcement';

	const existing = await prisma.inboxRead.findFirst({
		where: {
			userId: locals.user.id,
			itemType,
			itemId: params.id
		},
		select: { id: true }
	});

	if (!existing) {
		await prisma.inboxRead.create({
			data: {
				userId: locals.user.id,
				itemType,
				itemId: params.id
			}
		});
	}

	return json({ success: true });
};

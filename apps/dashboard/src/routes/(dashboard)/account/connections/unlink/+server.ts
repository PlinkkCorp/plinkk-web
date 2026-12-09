import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { prisma } from '@plinkk/prisma';
import { z } from 'zod';

const unlinkSchema = z.object({
	provider: z.string().trim().min(1).max(32)
});

export const POST: RequestHandler = async ({ locals, request }) => {
	if (!locals.user) return json({ error: 'Non authentifié' }, { status: 401 });

	const body = await request.json().catch(() => null);
	const parsed = unlinkSchema.safeParse(body);
	if (!parsed.success) return json({ error: 'Provider invalide' }, { status: 400 });

	await prisma.connection.deleteMany({
		where: {
			userId: locals.user.id,
			provider: parsed.data.provider
		}
	});

	return json({ success: true });
};

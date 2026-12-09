import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { prisma } from '@plinkk/prisma';
import { z } from 'zod';

const usernameSchema = z.object({
	userName: z.string().trim().min(2).max(48)
});

export const POST: RequestHandler = async ({ locals, request }) => {
	if (!locals.user) return json({ error: 'Non authentifié' }, { status: 401 });

	const body = await request.json().catch(() => null);
	const parsed = usernameSchema.safeParse(body);
	if (!parsed.success) return json({ error: 'Nom invalide' }, { status: 400 });

	await prisma.user.update({
		where: { id: locals.user.id },
		data: { userName: parsed.data.userName }
	});

	return json({ success: true });
};

import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { prisma } from '@plinkk/prisma';
import { z } from 'zod';

const verifySchema = z.object({
	plinkkId: z.string().min(1)
});

export const POST: RequestHandler = async ({ locals, request }) => {
	if (!locals.user) return json({ error: 'Non authentifié' }, { status: 401 });

	const body = await request.json().catch(() => null);
	const parsed = verifySchema.safeParse(body);
	if (!parsed.success) return json({ error: 'Données invalides' }, { status: 400 });

	const host = await prisma.host.findFirst({
		where: {
			plinkkId: parsed.data.plinkkId,
			plinkk: { userId: locals.user.id }
		}
	});
	if (!host) return json({ error: 'Domaine introuvable' }, { status: 404 });

	await prisma.host.update({
		where: { id: host.id },
		data: { verified: true }
	});

	return json({ verified: true });
};

import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { prisma } from '@plinkk/prisma';
import { z } from 'zod';

const proposeUpdateSchema = z.object({
	data: z.record(z.string(), z.unknown()),
	message: z.string().trim().max(512).optional()
});

export const POST: RequestHandler = async ({ locals, params, request }) => {
	if (!locals.user) return json({ error: 'Non authentifié' }, { status: 401 });

	const existing = await prisma.theme.findFirst({
		where: { id: params.id, authorId: locals.user.id }
	});
	if (!existing) {
		return json({ error: 'Thème introuvable' }, { status: 404 });
	}

	const body = await request.json().catch(() => null);
	const parsed = proposeUpdateSchema.safeParse(body);
	if (!parsed.success) {
		return json({ error: 'Données invalides' }, { status: 400 });
	}

	const updated = await prisma.theme.update({
		where: { id: existing.id },
		data: {
			pendingUpdateMessage: parsed.data.message ?? null,
			pendingUpdateAt: new Date()
		}
	});

	return json(updated);
};

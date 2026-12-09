import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { prisma } from '@plinkk/prisma';
import { z } from 'zod';

const configPlinkkSchema = z.record(z.string(), z.unknown());

export const PATCH: RequestHandler = async ({ locals, params, request }) => {
	if (!locals.user) return json({ error: 'Non authentifié' }, { status: 401 });

	const plinkk = await prisma.plinkk.findFirst({
		where: { id: params.id, userId: locals.user.id },
		select: { id: true }
	});
	if (!plinkk) return json({ error: 'Plinkk introuvable' }, { status: 404 });

	const body = await request.json().catch(() => null);
	const parsed = configPlinkkSchema.safeParse(body);
	if (!parsed.success) return json({ error: 'Données invalides' }, { status: 400 });

	const settings = await prisma.plinkkSettings.upsert({
		where: { plinkkId: plinkk.id },
		create: {
			plinkkId: plinkk.id,
			...(parsed.data as Record<string, unknown>)
		} as any,
		update: parsed.data as any
	});

	return json({ success: true, settings });
};

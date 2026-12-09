import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { prisma } from '@plinkk/prisma';
import { z } from 'zod';
import crypto from 'node:crypto';

const hostSchema = z.object({
	hostname: z.string().trim().min(3).max(255),
	plinkkId: z.string().min(1)
});

const deleteHostSchema = z.object({
	plinkkId: z.string().min(1)
});

export const POST: RequestHandler = async ({ locals, request }) => {
	if (!locals.user) return json({ error: 'Non authentifié' }, { status: 401 });

	const body = await request.json().catch(() => null);
	const parsed = hostSchema.safeParse(body);
	if (!parsed.success) return json({ error: 'Données invalides' }, { status: 400 });

	const plinkk = await prisma.plinkk.findFirst({
		where: { id: parsed.data.plinkkId, userId: locals.user.id },
		select: { id: true }
	});
	if (!plinkk) return json({ error: 'Plinkk introuvable' }, { status: 404 });

	const hostname = parsed.data.hostname.toLowerCase();
	const token = crypto.randomBytes(12).toString('hex');

	await prisma.host.upsert({
		where: { plinkkId: plinkk.id },
		create: {
			id: hostname,
			plinkkId: plinkk.id,
			verifyToken: token,
			verified: false
		},
		update: {
			id: hostname,
			verifyToken: token,
			verified: false
		}
	});

	return json({ verified: false, token });
};

export const DELETE: RequestHandler = async ({ locals, request }) => {
	if (!locals.user) return json({ error: 'Non authentifié' }, { status: 401 });

	const body = await request.json().catch(() => null);
	const parsed = deleteHostSchema.safeParse(body);
	if (!parsed.success) return json({ error: 'Données invalides' }, { status: 400 });

	const plinkk = await prisma.plinkk.findFirst({
		where: { id: parsed.data.plinkkId, userId: locals.user.id },
		select: { id: true }
	});
	if (!plinkk) return json({ error: 'Plinkk introuvable' }, { status: 404 });

	await prisma.host.deleteMany({ where: { plinkkId: plinkk.id } });
	return json({ success: true });
};

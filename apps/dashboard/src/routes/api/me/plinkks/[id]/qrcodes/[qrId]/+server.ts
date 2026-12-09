import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { prisma } from '@plinkk/prisma';
import { z } from 'zod';

const updateQrSchema = z.record(z.string(), z.unknown());

export const PATCH: RequestHandler = async ({ locals, params, request }) => {
	if (!locals.user) return json({ error: 'Non authentifié' }, { status: 401 });

	const existing = await prisma.qrCode.findFirst({
		where: {
			id: params.qrId,
			plinkkId: params.id,
			plinkk: { userId: locals.user.id }
		},
		select: { id: true }
	});
	if (!existing) return json({ error: 'QR Code introuvable' }, { status: 404 });

	const body = await request.json().catch(() => null);
	const parsed = updateQrSchema.safeParse(body);
	if (!parsed.success) return json({ error: 'Données invalides' }, { status: 400 });

	const item = await prisma.qrCode.update({
		where: { id: existing.id },
		data: parsed.data as any
	});

	return json({ item });
};

export const DELETE: RequestHandler = async ({ locals, params }) => {
	if (!locals.user) return json({ error: 'Non authentifié' }, { status: 401 });

	const existing = await prisma.qrCode.findFirst({
		where: {
			id: params.qrId,
			plinkkId: params.id,
			plinkk: { userId: locals.user.id }
		},
		select: { id: true }
	});
	if (!existing) return json({ error: 'QR Code introuvable' }, { status: 404 });

	await prisma.qrCode.delete({ where: { id: existing.id } });
	return json({ success: true });
};

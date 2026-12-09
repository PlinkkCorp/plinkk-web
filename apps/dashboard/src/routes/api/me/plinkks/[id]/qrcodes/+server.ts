import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { prisma } from '@plinkk/prisma';
import { z } from 'zod';
import crypto from 'node:crypto';

const qrPayloadSchema = z.object({
	label: z.string().trim().max(128).optional(),
	targetType: z.string().max(32).optional(),
	targetUrl: z.string().max(2048).optional().nullable(),
	fgColor: z.string().max(32).optional(),
	bgColor: z.string().max(32).optional(),
	dotStyle: z.string().max(32).optional(),
	cornerStyle: z.string().max(32).optional(),
	includeImage: z.boolean().optional(),
	imageUrl: z.string().max(1024).optional().nullable(),
	imageSize: z.number().optional(),
	logoColor: z.string().max(32).optional()
});

export const GET: RequestHandler = async ({ locals, params }) => {
	if (!locals.user) return json({ error: 'Non authentifié' }, { status: 401 });

	const plinkk = await prisma.plinkk.findFirst({
		where: { id: params.id, userId: locals.user.id },
		select: { id: true }
	});
	if (!plinkk) return json({ error: 'Plinkk introuvable' }, { status: 404 });

	const items = await prisma.qrCode.findMany({
		where: { plinkkId: plinkk.id },
		orderBy: { createdAt: 'desc' }
	});

	return json({ items });
};

export const POST: RequestHandler = async ({ locals, params, request }) => {
	if (!locals.user) return json({ error: 'Non authentifié' }, { status: 401 });

	const plinkk = await prisma.plinkk.findFirst({
		where: { id: params.id, userId: locals.user.id },
		select: { id: true }
	});
	if (!plinkk) return json({ error: 'Plinkk introuvable' }, { status: 404 });

	const body = await request.json().catch(() => null);
	const parsed = qrPayloadSchema.safeParse(body);
	if (!parsed.success) return json({ error: 'Données invalides' }, { status: 400 });

	const slug = crypto.randomBytes(5).toString('hex');
	const item = await prisma.qrCode.create({
		data: {
			plinkkId: plinkk.id,
			slug,
			...(parsed.data as Record<string, unknown>)
		} as any
	});

	return json({ item }, { status: 201 });
};

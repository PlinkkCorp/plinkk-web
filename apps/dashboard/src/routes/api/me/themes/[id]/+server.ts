import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { prisma } from '@plinkk/prisma';
import { z } from 'zod';

const updateThemeSchema = z.object({
	name: z.string().trim().min(1).max(64).optional(),
	description: z.string().trim().max(512).optional(),
	data: z.record(z.string(), z.unknown()).optional(),
	isPrivate: z.boolean().optional()
});

export const PATCH: RequestHandler = async ({ locals, params, request }) => {
	if (!locals.user) return json({ error: 'Non authentifié' }, { status: 401 });

	const existing = await prisma.theme.findFirst({
		where: { id: params.id, authorId: locals.user.id }
	});
	if (!existing) {
		return json({ error: 'Thème introuvable' }, { status: 404 });
	}

	const body = await request.json().catch(() => null);
	const parsed = updateThemeSchema.safeParse(body);
	if (!parsed.success) {
		return json({ error: 'Données invalides' }, { status: 400 });
	}

	const updated = await prisma.theme.update({
		where: { id: existing.id },
		data: {
			...(parsed.data.name !== undefined ? { name: parsed.data.name } : {}),
			...(parsed.data.description !== undefined ? { description: parsed.data.description } : {}),
			...(parsed.data.data !== undefined ? { data: parsed.data.data as any } : {}),
			...(parsed.data.isPrivate !== undefined ? { isPrivate: parsed.data.isPrivate } : {})
		}
	});

	return json(updated);
};

export const DELETE: RequestHandler = async ({ locals, params }) => {
	if (!locals.user) return json({ error: 'Non authentifié' }, { status: 401 });

	const existing = await prisma.theme.findFirst({
		where: { id: params.id, authorId: locals.user.id },
		select: { id: true }
	});
	if (!existing) {
		return json({ error: 'Thème introuvable' }, { status: 404 });
	}

	await prisma.theme.delete({ where: { id: existing.id } });
	return json({ success: true });
};

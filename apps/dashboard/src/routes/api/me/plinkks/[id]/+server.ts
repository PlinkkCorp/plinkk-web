import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { prisma } from '@plinkk/prisma';
import { z } from 'zod';

const updatePlinkkSchema = z.object({
	name: z.string().trim().min(1).max(64).optional(),
	slug: z
		.string()
		.trim()
		.min(2)
		.max(48)
		.regex(/^[a-zA-Z0-9_-]+$/)
		.optional(),
	showInSearch: z.boolean().optional(),
	passwordEnabled: z.boolean().optional(),
	password: z.string().max(128).optional().nullable(),
	nsfw: z.boolean().optional(),
	active: z.boolean().optional()
});

export const PATCH: RequestHandler = async ({ locals, params, request }) => {
	if (!locals.user) return json({ error: 'Non authentifié' }, { status: 401 });

	const existing = await prisma.plinkk.findFirst({
		where: { id: params.id, userId: locals.user.id }
	});
	if (!existing) return json({ error: 'Plinkk introuvable' }, { status: 404 });

	const body = await request.json().catch(() => null);
	const parsed = updatePlinkkSchema.safeParse(body);
	if (!parsed.success) return json({ error: 'Données invalides' }, { status: 400 });

	if (parsed.data.slug && parsed.data.slug.toLowerCase() !== existing.slug) {
		const conflict = await prisma.plinkk.findFirst({
			where: { slug: parsed.data.slug.toLowerCase() },
			select: { id: true }
		});
		if (conflict) return json({ error: 'Ce slug est déjà utilisé' }, { status: 409 });
	}

	const updated = await prisma.plinkk.update({
		where: { id: existing.id },
		data: {
			...(parsed.data.name !== undefined ? { name: parsed.data.name } : {}),
			...(parsed.data.slug !== undefined ? { slug: parsed.data.slug.toLowerCase() } : {}),
			...(parsed.data.showInSearch !== undefined ? { showInSearch: parsed.data.showInSearch } : {}),
			...(parsed.data.nsfw !== undefined ? { nsfw: parsed.data.nsfw } : {}),
			...(parsed.data.active !== undefined ? { active: parsed.data.active } : {})
		}
	});

	return json(updated);
};

export const DELETE: RequestHandler = async ({ locals, params }) => {
	if (!locals.user) return json({ error: 'Non authentifié' }, { status: 401 });

	const existing = await prisma.plinkk.findFirst({
		where: { id: params.id, userId: locals.user.id },
		select: { id: true }
	});
	if (!existing) return json({ error: 'Plinkk introuvable' }, { status: 404 });

	await prisma.plinkk.delete({ where: { id: existing.id } });
	return json({ success: true });
};

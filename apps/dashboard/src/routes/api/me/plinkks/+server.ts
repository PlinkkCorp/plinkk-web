import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { prisma } from '@plinkk/prisma';
import { z } from 'zod';

const createPlinkkSchema = z.object({
	slug: z
		.string()
		.trim()
		.min(2)
		.max(48)
		.regex(/^[a-zA-Z0-9_-]+$/),
	name: z.string().trim().max(64).optional()
});

export const POST: RequestHandler = async ({ locals, request }) => {
	if (!locals.user) return json({ error: 'Non authentifié' }, { status: 401 });

	const body = await request.json().catch(() => null);
	const parsed = createPlinkkSchema.safeParse(body);
	if (!parsed.success) {
		return json({ error: 'Slug invalide' }, { status: 400 });
	}

	const slug = parsed.data.slug.toLowerCase();
	const existing = await prisma.plinkk.findFirst({ where: { slug }, select: { id: true } });
	if (existing) {
		return json({ error: 'Ce slug est déjà utilisé' }, { status: 409 });
	}

	const count = await prisma.plinkk.count({ where: { userId: locals.user.id } });
	const maxPages = (locals.user.premium ? 5 : 1) + (locals.user.extraPlinkks ?? 0);
	if (count >= maxPages) {
		return json(
			{
				error: 'max_pages_reached',
				canUpgrade: !locals.user.premium,
				message: 'Limite de pages atteinte pour votre offre.'
			},
			{ status: 403 }
		);
	}

	const created = await prisma.plinkk.create({
		data: {
			userId: locals.user.id,
			slug,
			name: parsed.data.name || slug,
			isDefault: count === 0
		}
	});

	return json(created, { status: 201 });
};

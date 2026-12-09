import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { prisma } from '@plinkk/prisma';
import { z } from 'zod';

const createRedirectSchema = z.object({
	slug: z
		.string()
		.trim()
		.min(1)
		.max(64)
		.regex(/^[a-zA-Z0-9_-]+$/),
	targetUrl: z.string().trim().url().max(2048),
	title: z.string().trim().max(128).optional(),
	isActive: z.boolean().optional().default(true),
	expiresAt: z.string().datetime().optional().nullable()
});

export const POST: RequestHandler = async ({ locals, request }) => {
	if (!locals.user) return json({ error: 'Non authentifié' }, { status: 401 });

	const body = await request.json().catch(() => null);
	const parsed = createRedirectSchema.safeParse(body);
	if (!parsed.success) {
		return json({ error: 'Données invalides' }, { status: 400 });
	}

	const slug = parsed.data.slug.toLowerCase();
	const existing = await prisma.redirect.findUnique({ where: { slug } });
	if (existing) {
		return json({ error: 'Ce slug est déjà utilisé' }, { status: 409 });
	}

	const created = await prisma.redirect.create({
		data: {
			userId: locals.user.id,
			slug,
			targetUrl: parsed.data.targetUrl,
			title: parsed.data.title ?? null,
			isActive: parsed.data.isActive,
			expiresAt: parsed.data.expiresAt ? new Date(parsed.data.expiresAt) : null
		}
	});

	return json(created, { status: 201 });
};

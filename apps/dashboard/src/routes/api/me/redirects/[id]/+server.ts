import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { prisma } from '@plinkk/prisma';
import { z } from 'zod';

const updateRedirectSchema = z.object({
	slug: z
		.string()
		.trim()
		.min(1)
		.max(64)
		.regex(/^[a-zA-Z0-9_-]+$/)
		.optional(),
	targetUrl: z.string().trim().url().max(2048).optional(),
	title: z.string().trim().max(128).optional().nullable(),
	isActive: z.boolean().optional(),
	expiresAt: z.string().datetime().optional().nullable()
});

export const PATCH: RequestHandler = async ({ locals, params, request }) => {
	if (!locals.user) return json({ error: 'Non authentifié' }, { status: 401 });

	const existing = await prisma.redirect.findFirst({
		where: { id: params.id, userId: locals.user.id }
	});
	if (!existing) {
		return json({ error: 'Redirection introuvable' }, { status: 404 });
	}

	const body = await request.json().catch(() => null);
	const parsed = updateRedirectSchema.safeParse(body);
	if (!parsed.success) {
		return json({ error: 'Données invalides' }, { status: 400 });
	}

	if (parsed.data.slug && parsed.data.slug.toLowerCase() !== existing.slug) {
		const conflict = await prisma.redirect.findUnique({
			where: { slug: parsed.data.slug.toLowerCase() }
		});
		if (conflict) {
			return json({ error: 'Ce slug est déjà utilisé' }, { status: 409 });
		}
	}

	const updated = await prisma.redirect.update({
		where: { id: existing.id },
		data: {
			...(parsed.data.slug !== undefined ? { slug: parsed.data.slug.toLowerCase() } : {}),
			...(parsed.data.targetUrl !== undefined ? { targetUrl: parsed.data.targetUrl } : {}),
			...(parsed.data.title !== undefined ? { title: parsed.data.title } : {}),
			...(parsed.data.isActive !== undefined ? { isActive: parsed.data.isActive } : {}),
			...(parsed.data.expiresAt !== undefined
				? { expiresAt: parsed.data.expiresAt ? new Date(parsed.data.expiresAt) : null }
				: {})
		}
	});

	return json(updated);
};

export const DELETE: RequestHandler = async ({ locals, params }) => {
	if (!locals.user) return json({ error: 'Non authentifié' }, { status: 401 });

	const existing = await prisma.redirect.findFirst({
		where: { id: params.id, userId: locals.user.id },
		select: { id: true }
	});
	if (!existing) {
		return json({ error: 'Redirection introuvable' }, { status: 404 });
	}

	await prisma.redirect.delete({ where: { id: existing.id } });
	return json({ success: true });
};

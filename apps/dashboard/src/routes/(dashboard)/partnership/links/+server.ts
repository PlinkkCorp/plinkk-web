import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { prisma } from '@plinkk/prisma';
import { z } from 'zod';
import crypto from 'node:crypto';

const createLinkSchema = z.object({
	type: z.enum(['STANDARD', 'CUSTOM']).default('STANDARD'),
	slug: z
		.string()
		.trim()
		.min(2)
		.max(32)
		.regex(/^[a-zA-Z0-9_-]+$/)
		.optional()
});

export const POST: RequestHandler = async ({ locals, request }) => {
	if (!locals.user) return json({ error: 'Non authentifié' }, { status: 401 });

	const partner = await prisma.partner.findUnique({
		where: { userId: locals.user.id },
		select: { id: true }
	});
	if (!partner) {
		return json({ error: 'Compte partenaire requis' }, { status: 403 });
	}

	const body = await request.json().catch(() => null);
	const parsed = createLinkSchema.safeParse(body);
	if (!parsed.success) {
		return json({ error: 'Données invalides' }, { status: 400 });
	}

	const slug =
		parsed.data.type === 'CUSTOM' && parsed.data.slug
			? parsed.data.slug.toLowerCase()
			: crypto.randomBytes(4).toString('hex');

	const existing = await prisma.affiliateLink.findUnique({ where: { slug } });
	if (existing) {
		return json({ error: 'Ce slug est déjà utilisé' }, { status: 409 });
	}

	const link = await prisma.affiliateLink.create({
		data: {
			userId: locals.user.id,
			slug,
			type: parsed.data.type
		}
	});

	return json({ link }, { status: 201 });
};

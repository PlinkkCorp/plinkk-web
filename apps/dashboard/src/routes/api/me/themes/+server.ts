import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { prisma } from '@plinkk/prisma';
import { z } from 'zod';

const createThemeSchema = z.object({
	name: z.string().trim().min(1).max(64),
	description: z.string().trim().max(512).optional().default(''),
	data: z.record(z.string(), z.unknown()),
	isPrivate: z.boolean().optional().default(false)
});

export const POST: RequestHandler = async ({ locals, request }) => {
	if (!locals.user) return json({ error: 'Non authentifié' }, { status: 401 });

	const body = await request.json().catch(() => null);
	const parsed = createThemeSchema.safeParse(body);
	if (!parsed.success) {
		return json({ error: 'Données invalides' }, { status: 400 });
	}

	const created = await prisma.theme.create({
		data: {
			authorId: locals.user.id,
			name: parsed.data.name,
			description: parsed.data.description,
			data: parsed.data.data as any,
			isPrivate: parsed.data.isPrivate,
			status: 'DRAFT'
		}
	});

	return json(created, { status: 201 });
};

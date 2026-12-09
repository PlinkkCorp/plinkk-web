import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { prisma } from '@plinkk/prisma';
import { z } from 'zod';

const selectThemeSchema = z.object({
	themeId: z.string().min(1)
});

export const POST: RequestHandler = async ({ locals, request }) => {
	if (!locals.user) return json({ error: 'Non authentifié' }, { status: 401 });

	const body = await request.json().catch(() => null);
	const parsed = selectThemeSchema.safeParse(body);
	if (!parsed.success) {
		return json({ error: 'Données invalides' }, { status: 400 });
	}

	const theme = await prisma.theme.findFirst({
		where: {
			id: parsed.data.themeId,
			OR: [{ authorId: locals.user.id }, { status: 'APPROVED', isPrivate: false }]
		},
		select: { id: true }
	});

	if (!theme) {
		return json({ error: 'Thème introuvable' }, { status: 404 });
	}

	return json({ success: true, themeId: theme.id });
};

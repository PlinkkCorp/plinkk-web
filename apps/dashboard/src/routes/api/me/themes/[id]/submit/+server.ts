import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { prisma } from '@plinkk/prisma';

export const POST: RequestHandler = async ({ locals, params }) => {
	if (!locals.user) return json({ error: 'Non authentifié' }, { status: 401 });

	const existing = await prisma.theme.findFirst({
		where: { id: params.id, authorId: locals.user.id },
		select: { id: true }
	});
	if (!existing) {
		return json({ error: 'Thème introuvable' }, { status: 404 });
	}

	const updated = await prisma.theme.update({
		where: { id: existing.id },
		data: { status: 'SUBMITTED', isPrivate: false }
	});

	return json(updated);
};

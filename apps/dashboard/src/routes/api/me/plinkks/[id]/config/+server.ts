import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { prisma } from '@plinkk/prisma';

export const GET: RequestHandler = async ({ locals, params }) => {
	if (!locals.user) return json({ error: 'Non authentifié' }, { status: 401 });

	const plinkk = await prisma.plinkk.findFirst({
		where: { id: params.id, userId: locals.user.id },
		include: { settings: true }
	});

	if (!plinkk) return json({ error: 'Plinkk introuvable' }, { status: 404 });

	return json({ plinkk, settings: plinkk.settings });
};

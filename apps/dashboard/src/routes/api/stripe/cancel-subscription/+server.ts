import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { prisma } from '@plinkk/prisma';

export const POST: RequestHandler = async ({ locals }) => {
	if (!locals.user) return json({ error: 'Non authentifié' }, { status: 401 });

	await prisma.user.update({
		where: { id: locals.user.id },
		data: {
			isPremium: false
		}
	});

	return json({ success: true, message: 'Résiliation programmée' });
};

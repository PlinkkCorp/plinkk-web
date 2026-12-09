import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { prisma } from '@plinkk/prisma';

export const DELETE: RequestHandler = async ({ locals, params }) => {
	if (!locals.user) return json({ error: 'Non authentifié' }, { status: 401 });

	const lead = await prisma.pageStat.findFirst({
		where: {
			id: params.id,
			eventType: 'LEAD',
			plinkk: { userId: locals.user.id }
		},
		select: { id: true }
	});

	if (!lead) {
		return json({ error: 'Soumission introuvable' }, { status: 404 });
	}

	await prisma.pageStat.delete({ where: { id: lead.id } });
	return json({ success: true });
};

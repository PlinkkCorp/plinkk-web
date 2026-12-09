import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { prisma } from '@plinkk/prisma';

export const GET: RequestHandler = async ({ locals, params }) => {
	if (!locals.user) return json({ error: 'Non authentifié' }, { status: 401 });

	const bugReport = await prisma.bugReport.findFirst({
		where: {
			id: params.id,
			userId: locals.user.id
		},
		include: {
			conversation: {
				include: {
					messages: {
						orderBy: { createdAt: 'asc' }
					}
				}
			}
		}
	});

	if (!bugReport) {
		return json({ error: 'Ticket introuvable' }, { status: 404 });
	}

	return json({ bugReport });
};

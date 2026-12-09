import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { prisma } from '@plinkk/prisma';
import { z } from 'zod';

const respondSchema = z.object({
	message: z.string().trim().min(1).max(4000)
});

export const POST: RequestHandler = async ({ locals, params, request }) => {
	if (!locals.user) return json({ error: 'Non authentifié' }, { status: 401 });

	const body = await request.json().catch(() => null);
	const parsed = respondSchema.safeParse(body);
	if (!parsed.success) {
		return json({ error: 'Message invalide' }, { status: 400 });
	}

	const bugReport = await prisma.bugReport.findFirst({
		where: {
			id: params.id,
			userId: locals.user.id
		},
		select: { id: true, conversationId: true }
	});

	if (!bugReport) {
		return json({ error: 'Ticket introuvable' }, { status: 404 });
	}

	let conversationId = bugReport.conversationId;
	if (!conversationId) {
		const conv = await prisma.conversation.create({ data: {} });
		conversationId = conv.id;
		await prisma.bugReport.update({
			where: { id: bugReport.id },
			data: { conversationId }
		});
	}

	const created = await prisma.conversationMessage.create({
		data: {
			conversationId,
			from: 'user',
			message: parsed.data.message
		}
	});

	return json({ message: created }, { status: 201 });
};

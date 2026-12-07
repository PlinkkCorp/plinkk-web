import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { prisma } from '@plinkk/prisma';
import { requireAdminApi } from '$lib/server/adminApi';
import { logAdminAction } from '$lib/adminLogger';

export const POST: RequestHandler = async ({ locals, params, request, getClientAddress }) => {
	const auth = await requireAdminApi(locals, 'VIEW_ADMIN');
	if (!auth.ok) return auth.response;

	const { id } = params;
	try {
		const body = (await request.json().catch(() => ({}))) as {
			message?: string;
			status?: string;
		};
		const message = body.message?.trim();
		if (!message) {
			return json({ error: 'Message requis' }, { status: 400 });
		}

		const report = await prisma.bugReport.findUnique({
			where: { id },
			include: { conversation: true }
		});
		if (!report) return json({ error: 'Signalement introuvable' }, { status: 404 });

		let conversationId = report.conversation?.id;
		if (!conversationId) {
			const conv = await prisma.conversation.create({
				data: { type: 'BUG_REPORT' }
			});
			conversationId = conv.id;
			await prisma.bugReport.update({
				where: { id },
				data: { conversationId }
			});
		}

		await prisma.conversationMessage.create({
			data: {
				conversationId,
				from: 'admin',
				message
			}
		});

		if (body.status && ['PENDING', 'IN_PROGRESS', 'RESOLVED', 'DISMISSED'].includes(body.status)) {
			await prisma.bugReport.update({
				where: { id },
				data: { status: body.status }
			});
		}

		await logAdminAction(
			auth.user.id,
			'REPLY_BUG_REPORT',
			id,
			{ status: body.status || report.status },
			getClientAddress()
		).catch(() => {});

		return json({ success: true });
	} catch (err) {
		console.error('Error in POST /admin/bug-reports/[id]/respond:', err);
		return json({ error: "Impossible d'envoyer la réponse" }, { status: 500 });
	}
};

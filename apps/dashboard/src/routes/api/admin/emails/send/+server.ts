import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { prisma } from '@plinkk/prisma';
import { requireAdminApi } from '$lib/server/adminApi';
import { emailQueueService } from '../../../../../services/emailQueueService';
import { logAdminAction } from '$lib/adminLogger';

export const POST: RequestHandler = async ({ locals, request, getClientAddress }) => {
	const auth = await requireAdminApi(locals, 'SEND_EMAILS');
	if (!auth.ok) return auth.response;

	try {
		const body = (await request.json().catch(() => ({}))) as {
			subject?: string;
			html?: string;
			targetType?: 'all' | 'role' | 'custom';
			roleId?: string;
			emails?: string[];
		};

		const subject = body.subject?.trim();
		const html = body.html?.trim();
		if (!subject || !html) {
			return json({ error: 'Sujet et contenu HTML requis' }, { status: 400 });
		}

		let recipients: Array<{ email: string; userId?: string }> = [];
		if (body.targetType === 'custom' && Array.isArray(body.emails)) {
			recipients = body.emails.map((email) => ({ email: email.trim() })).filter((r) => r.email);
		} else if (body.targetType === 'role' && body.roleId) {
			const users = await prisma.user.findMany({
				where: { roleId: body.roleId },
				select: { id: true, email: true }
			});
			recipients = users.map((u) => ({ email: u.email, userId: u.id }));
		} else {
			const users = await prisma.user.findMany({ select: { id: true, email: true } });
			recipients = users.map((u) => ({ email: u.email, userId: u.id }));
		}

		for (const r of recipients) {
			await emailQueueService.enqueue(
				{
					to: r.email,
					subject,
					html
				},
				'ADMIN_CAMPAIGN'
			);
		}

		await logAdminAction(
			auth.user.id,
			'SEND_ADMIN_EMAILS',
			undefined,
			{ subject, count: recipients.length, targetType: body.targetType },
			getClientAddress()
		).catch(() => {});

		return json({ success: true, queued: recipients.length });
	} catch (err) {
		console.error('Error in POST /api/admin/emails/send:', err);
		return json({ error: "Impossible de programmer l'envoi" }, { status: 500 });
	}
};

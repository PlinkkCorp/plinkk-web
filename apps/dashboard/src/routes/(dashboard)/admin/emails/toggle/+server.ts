import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { prisma } from '@plinkk/prisma';
import { requireAdminApi } from '$lib/server/adminApi';
import { logAdminAction } from '$lib/adminLogger';

export const POST: RequestHandler = async ({ locals, request, getClientAddress }) => {
	const auth = await requireAdminApi(locals, 'SEND_EMAILS');
	if (!auth.ok) return auth.response;

	try {
		const body = (await request.json().catch(() => ({}))) as { enabled?: boolean };
		const enabled = Boolean(body.enabled);

		await prisma.siteSetting.upsert({
			where: { key: 'email_campaigns_enabled' },
			create: { key: 'email_campaigns_enabled', value: String(enabled) },
			update: { value: String(enabled) }
		});

		await logAdminAction(
			auth.user.id,
			'TOGGLE_EMAIL_CAMPAIGNS',
			undefined,
			{ enabled },
			getClientAddress()
		).catch(() => {});

		return json({ success: true, enabled });
	} catch (err) {
		console.error('Error in POST /admin/emails/toggle:', err);
		return json({ error: 'Impossible de modifier le paramètre email' }, { status: 500 });
	}
};

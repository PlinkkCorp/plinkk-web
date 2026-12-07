import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { prisma } from '@plinkk/prisma';
import { requireAdminApi } from '$lib/server/adminApi';
import { logAdminAction } from '$lib/adminLogger';

export const POST: RequestHandler = async ({ locals, params, getClientAddress }) => {
	const auth = await requireAdminApi(locals, 'MANAGE_USERS');
	if (!auth.ok) return auth.response;

	const { id } = params;
	try {
		await prisma.user.update({
			where: { id },
			data: { twoFactorEnabled: false, twoFactorSecret: null }
		});
		await logAdminAction(auth.user.id, 'DISABLE_2FA', id, null, getClientAddress()).catch(() => {});
		return json({ success: true });
	} catch (err) {
		console.error('Error in POST /admin/users/[id]/2fa/disable:', err);
		return json({ error: 'Impossible de désactiver la 2FA' }, { status: 500 });
	}
};

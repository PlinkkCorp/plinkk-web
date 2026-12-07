import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { prisma } from '@plinkk/prisma';
import { requireAdminApi } from '$lib/server/adminApi';
import { logAdminAction } from '$lib/adminLogger';

export const DELETE: RequestHandler = async ({ locals, params, getClientAddress }) => {
	const auth = await requireAdminApi(locals, 'MANAGE_USERS');
	if (!auth.ok) return auth.response;

	const { id } = params;
	try {
		await prisma.session.delete({ where: { id } });
		await logAdminAction(auth.user.id, 'REVOKE_SESSION', id, null, getClientAddress()).catch(() => {});
		return json({ success: true });
	} catch (err) {
		console.error('Error in DELETE /admin/sessions/[id]:', err);
		return json({ error: 'Impossible de révoquer la session' }, { status: 500 });
	}
};

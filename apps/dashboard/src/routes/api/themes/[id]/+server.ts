import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { prisma } from '@plinkk/prisma';
import { requireAdminApi } from '$lib/server/adminApi';
import { logAdminAction } from '$lib/adminLogger';

export const DELETE: RequestHandler = async ({ locals, params, getClientAddress }) => {
	const auth = await requireAdminApi(locals, ['VIEW_ADMIN', 'MANAGE_THEMES']);
	if (!auth.ok) return auth.response;

	const { id } = params;
	try {
		await prisma.theme.delete({ where: { id } });
		await logAdminAction(auth.user.id, 'DELETE_THEME', id, null, getClientAddress()).catch(() => {});
		return json({ success: true });
	} catch (err) {
		console.error('Error in DELETE /api/themes/[id]:', err);
		return json({ error: 'Impossible de supprimer le thème' }, { status: 500 });
	}
};

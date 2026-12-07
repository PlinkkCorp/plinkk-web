import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { prisma } from '@plinkk/prisma';
import { requireAdminApi } from '$lib/server/adminApi';
import { logAdminAction } from '$lib/adminLogger';

export const DELETE: RequestHandler = async ({ locals, params, getClientAddress }) => {
	const auth = await requireAdminApi(locals, 'VIEW_ADMIN');
	if (!auth.ok) return auth.response;

	const { questId } = params;
	try {
		await prisma.partnerQuest.delete({ where: { id: questId } });
		await logAdminAction(
			auth.user.id,
			'DELETE_PARTNER_QUEST',
			questId,
			null,
			getClientAddress()
		).catch(() => {});
		return json({ success: true });
	} catch (err) {
		console.error('Error in DELETE /api/admin/partners/[id]/quests/[questId]:', err);
		return json({ error: 'Impossible de supprimer la quête' }, { status: 500 });
	}
};

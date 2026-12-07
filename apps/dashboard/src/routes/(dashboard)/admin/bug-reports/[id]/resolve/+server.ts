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
		const body = (await request.json().catch(() => ({}))) as { status?: string };
		const status = body.status;
		if (!status || !['PENDING', 'IN_PROGRESS', 'RESOLVED', 'DISMISSED'].includes(status)) {
			return json({ error: 'Statut invalide' }, { status: 400 });
		}

		await prisma.bugReport.update({
			where: { id },
			data: { status }
		});
		await logAdminAction(
			auth.user.id,
			'UPDATE_BUG_REPORT_STATUS',
			id,
			{ status },
			getClientAddress()
		).catch(() => {});

		return json({ success: true });
	} catch (err) {
		console.error('Error in POST /admin/bug-reports/[id]/resolve:', err);
		return json({ error: 'Impossible de mettre à jour le signalement' }, { status: 500 });
	}
};

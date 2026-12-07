import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { prisma } from '@plinkk/prisma';
import { requireAdminApi } from '$lib/server/adminApi';
import { logAdminAction } from '$lib/adminLogger';

const STATUS_BY_ACTION: Record<string, 'APPROVED' | 'REJECTED' | 'ARCHIVED' | 'SUBMITTED'> = {
	approve: 'APPROVED',
	reject: 'REJECTED',
	archive: 'ARCHIVED',
	unarchive: 'APPROVED',
	resubmit: 'SUBMITTED'
};

export const POST: RequestHandler = async ({ locals, params, getClientAddress }) => {
	const auth = await requireAdminApi(locals, ['VIEW_ADMIN', 'MANAGE_THEMES']);
	if (!auth.ok) return auth.response;

	const { id, action } = params;
	const status = STATUS_BY_ACTION[action];
	if (!status) {
		return json({ error: 'Action invalide' }, { status: 400 });
	}

	try {
		const theme = await prisma.theme.findUnique({ where: { id } });
		if (!theme) return json({ error: 'Thème introuvable' }, { status: 404 });

		await prisma.theme.update({
			where: { id },
			data: {
				status,
				...(action === 'approve' && theme.pendingUpdate
					? {
							pendingUpdate: false,
							pendingUpdateAt: null
						}
					: {})
			}
		});

		await logAdminAction(
			auth.user.id,
			`THEME_${action.toUpperCase()}`,
			id,
			{ status },
			getClientAddress()
		).catch(() => {});

		return json({ success: true, status });
	} catch (err) {
		console.error(`Error in POST /api/themes/[id]/${action}:`, err);
		return json({ error: 'Impossible de modérer le thème' }, { status: 500 });
	}
};

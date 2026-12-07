import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { prisma } from '@plinkk/prisma';
import { requireAdminApi } from '$lib/server/adminApi';
import { logDetailedAdminAction } from '$lib/adminLogger';

export const PATCH: RequestHandler = async ({ locals, params, request, getClientAddress }) => {
	const auth = await requireAdminApi(locals, 'MANAGE_USERS');
	if (!auth.ok) return auth.response;

	const { id } = params;
	try {
		const body = (await request.json().catch(() => ({}))) as { isActive?: boolean };
		if (typeof body.isActive !== 'boolean') {
			return json({ error: 'isActive booléen requis' }, { status: 400 });
		}

		const plinkk = await prisma.plinkk.findUnique({
			where: { id },
			select: { id: true, userId: true, isActive: true, slug: true }
		});
		if (!plinkk) return json({ error: 'Plinkk introuvable' }, { status: 404 });

		await prisma.plinkk.update({
			where: { id },
			data: { isActive: body.isActive }
		});

		await logDetailedAdminAction(
			auth.user.id,
			'TOGGLE_PLINKK_ACTIVE',
			plinkk.userId,
			{ isActive: plinkk.isActive },
			{ isActive: body.isActive },
			getClientAddress(),
			{ plinkkId: id, slug: plinkk.slug }
		).catch(() => {});

		return json({ success: true, isActive: body.isActive });
	} catch (err) {
		console.error('Error in PATCH /admin/plinkks/[id]/active:', err);
		return json({ error: 'Impossible de modifier le statut du Plinkk' }, { status: 500 });
	}
};

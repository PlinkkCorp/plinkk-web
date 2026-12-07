import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { prisma } from '@plinkk/prisma';
import { requireAdminApi } from '$lib/server/adminApi';
import { createUserSession } from '$lib/server/auth';
import { logAdminAction } from '$lib/adminLogger';

export const POST: RequestHandler = async (event) => {
	const auth = await requireAdminApi(event.locals, 'MANAGE_USERS');
	if (!auth.ok) return auth.response;

	const { id } = event.params;
	try {
		const target = await prisma.user.findUnique({
			where: { id },
			select: { id: true, userName: true }
		});
		if (!target) return json({ error: 'Utilisateur introuvable' }, { status: 404 });

		await logAdminAction(
			auth.user.id,
			'IMPERSONATE_USER',
			id,
			{ targetUserName: target.userName },
			event.getClientAddress()
		).catch(() => {});

		await createUserSession(target.id, event);
		return json({ success: true });
	} catch (err) {
		console.error('Error in POST /admin/users/[id]/impersonate:', err);
		return json({ error: "Impossible d'usurper cette session" }, { status: 500 });
	}
};

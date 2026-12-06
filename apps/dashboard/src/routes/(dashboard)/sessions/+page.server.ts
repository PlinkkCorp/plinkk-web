import { fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { prisma } from '@plinkk/prisma';
import { SESSION_COOKIE_NAME } from '$lib/server/auth';
import { logUserAction } from '$lib/userLogger';

export const load: PageServerLoad = async ({ locals, cookies }) => {
	if (!locals.user) {
		throw redirect(302, '/login?returnTo=/sessions');
	}

	const currentSessionId = cookies.get(SESSION_COOKIE_NAME) || null;

	const sessions = await prisma.session.findMany({
		where: { userId: locals.user.id },
		orderBy: { createdAt: 'desc' },
		select: {
			id: true,
			userAgent: true,
			ip: true,
			createdAt: true,
			lastActiveAt: true,
			expiresAt: true
		}
	});

	return {
		sessions: sessions.map((s) => ({
			...s,
			createdAt: s.createdAt.toISOString(),
			lastActiveAt: s.lastActiveAt ? s.lastActiveAt.toISOString() : null,
			expiresAt: s.expiresAt.toISOString()
		})),
		currentSessionId
	};
};

export const actions: Actions = {
	revoke: async ({ request, locals, cookies, getClientAddress }) => {
		if (!locals.user) {
			return fail(401, { error: 'Non autorisé' });
		}

		const data = await request.formData();
		const sessionId = String(data.get('sessionId') || '');
		const currentSessionId = cookies.get(SESSION_COOKIE_NAME);

		if (!sessionId) {
			return fail(400, { error: 'Identifiant de session manquant' });
		}
		if (sessionId === currentSessionId) {
			return fail(400, { error: 'Impossible de révoquer la session actuelle' });
		}

		const session = await prisma.session.findUnique({ where: { id: sessionId } });
		if (!session || session.userId !== locals.user.id) {
			return fail(404, { error: 'Session introuvable' });
		}

		await prisma.session.delete({ where: { id: sessionId } });
		await logUserAction(
			locals.user.id,
			'REVOKE_SESSION',
			sessionId,
			{ ip: session.ip, userAgent: session.userAgent },
			getClientAddress()
		);

		return { success: true, revokedId: sessionId };
	}
};

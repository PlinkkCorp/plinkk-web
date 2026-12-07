import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { prisma } from '@plinkk/prisma';
import { requireAdminApi } from '$lib/server/adminApi';
import { logDetailedAdminAction } from '$lib/adminLogger';

export const POST: RequestHandler = async ({ locals, params, request, getClientAddress }) => {
	const auth = await requireAdminApi(locals, 'MANAGE_USERS');
	if (!auth.ok) return auth.response;

	const { id } = params;
	try {
		const body = (await request.json().catch(() => ({}))) as {
			reason?: string;
			time?: number;
		};
		const user = await prisma.user.findUnique({
			where: { id },
			select: { id: true, email: true }
		});
		if (!user) return json({ error: 'Utilisateur introuvable' }, { status: 404 });

		await prisma.bannedEmail.create({
			data: {
				email: user.email,
				reason: body.reason?.trim() || '',
				time: typeof body.time === 'number' && !Number.isNaN(body.time) ? body.time : null
			}
		});
		await prisma.session.deleteMany({ where: { userId: id } }).catch(() => {});

		await logDetailedAdminAction(
			auth.user.id,
			'BAN_EMAIL',
			id,
			{},
			{ email: user.email, reason: body.reason || '', time: body.time ?? null },
			getClientAddress()
		).catch(() => {});

		return json({ success: true });
	} catch (err) {
		console.error('Error in POST /admin/users/[id]/ban-email:', err);
		return json({ error: "Impossible de bannir l'email" }, { status: 500 });
	}
};

export const DELETE: RequestHandler = async ({ locals, params, getClientAddress }) => {
	const auth = await requireAdminApi(locals, 'MANAGE_USERS');
	if (!auth.ok) return auth.response;

	const { id } = params;
	try {
		const user = await prisma.user.findUnique({
			where: { id },
			select: { id: true, email: true }
		});
		if (!user) return json({ error: 'Utilisateur introuvable' }, { status: 404 });

		await prisma.bannedEmail.updateMany({
			where: { email: user.email, revoquedAt: null },
			data: { revoquedAt: new Date() }
		});

		await logDetailedAdminAction(
			auth.user.id,
			'UNBAN_EMAIL',
			id,
			{ email: user.email },
			{},
			getClientAddress()
		).catch(() => {});

		return json({ success: true });
	} catch (err) {
		console.error('Error in DELETE /admin/users/[id]/ban-email:', err);
		return json({ error: 'Impossible de révoquer le bannissement' }, { status: 500 });
	}
};

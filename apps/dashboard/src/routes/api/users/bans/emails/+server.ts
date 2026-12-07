import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { prisma } from '@plinkk/prisma';
import { requireAdminApi } from '$lib/server/adminApi';
import { logAdminAction } from '$lib/adminLogger';
import z from 'zod';

export const GET: RequestHandler = async ({ locals }) => {
	const auth = await requireAdminApi(locals, 'MANAGE_BANNED_EMAILS');
	if (!auth.ok) return auth.response;

	try {
		const bans = await prisma.bannedEmail.findMany({
			orderBy: { createdAt: 'desc' }
		});
		return json({
			bans: bans.map((b) => ({
				...b,
				createdAt: b.createdAt.toISOString(),
				revoquedAt: b.revoquedAt ? b.revoquedAt.toISOString() : null
			}))
		});
	} catch (err) {
		console.error('Error in GET /api/users/bans/emails:', err);
		return json({ error: 'Impossible de charger les emails bannis' }, { status: 500 });
	}
};

export const POST: RequestHandler = async ({ locals, request, getClientAddress }) => {
	const auth = await requireAdminApi(locals, 'MANAGE_BANNED_EMAILS');
	if (!auth.ok) return auth.response;

	try {
		const body = (await request.json().catch(() => ({}))) as {
			email?: string;
			reason?: string;
			time?: number;
		};
		const email = body.email?.trim().toLowerCase();
		if (!email || !z.string().email().safeParse(email).success) {
			return json({ error: 'Email invalide' }, { status: 400 });
		}

		const ban = await prisma.bannedEmail.create({
			data: {
				email,
				reason: body.reason?.trim() || '',
				time: typeof body.time === 'number' && !Number.isNaN(body.time) ? body.time : null
			}
		});
		await logAdminAction(
			auth.user.id,
			'BAN_EMAIL',
			email,
			{ email, reason: ban.reason, time: ban.time },
			getClientAddress()
		).catch(() => {});

		return json({ ban });
	} catch (err) {
		console.error('Error in POST /api/users/bans/emails:', err);
		return json({ error: "Impossible de bannir l'email" }, { status: 500 });
	}
};

export const DELETE: RequestHandler = async ({ locals, url, getClientAddress }) => {
	const auth = await requireAdminApi(locals, 'MANAGE_BANNED_EMAILS');
	if (!auth.ok) return auth.response;

	const email = url.searchParams.get('email')?.trim();
	if (!email) return json({ error: 'Email requis' }, { status: 400 });

	try {
		await prisma.bannedEmail.updateMany({
			where: { email, revoquedAt: null },
			data: { revoquedAt: new Date() }
		});
		await logAdminAction(
			auth.user.id,
			'UNBAN_EMAIL',
			undefined,
			{ email },
			getClientAddress()
		).catch(() => {});
		return json({ success: true });
	} catch (err) {
		console.error('Error in DELETE /api/users/bans/emails:', err);
		return json({ error: 'Impossible de révoquer le bannissement' }, { status: 500 });
	}
};

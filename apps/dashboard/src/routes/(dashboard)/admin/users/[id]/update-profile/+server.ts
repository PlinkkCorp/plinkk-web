import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { prisma } from '@plinkk/prisma';
import { requireAdminApi } from '$lib/server/adminApi';
import { logDetailedAdminAction } from '$lib/adminLogger';
import z from 'zod';

export const POST: RequestHandler = async ({ locals, params, request, getClientAddress }) => {
	const auth = await requireAdminApi(locals, 'MANAGE_USERS');
	if (!auth.ok) return auth.response;

	const { id } = params;
	try {
		const body = (await request.json().catch(() => ({}))) as {
			userName?: string;
			email?: string;
			publicEmail?: string | null;
		};

		const oldUser = await prisma.user.findUnique({
			where: { id },
			select: { email: true, userName: true, publicEmail: true }
		});
		if (!oldUser) return json({ error: 'Utilisateur introuvable' }, { status: 404 });

		const data: { userName?: string; email?: string; publicEmail?: string | null } = {};
		if (typeof body.userName === 'string' && body.userName.trim()) {
			data.userName = body.userName.trim();
		}
		if (typeof body.email === 'string' && body.email.trim()) {
			const email = body.email.trim().toLowerCase();
			if (!z.string().email().safeParse(email).success) {
				return json({ error: 'Email invalide' }, { status: 400 });
			}
			data.email = email;
		}
		if (body.publicEmail !== undefined) {
			const publicEmail = body.publicEmail ? String(body.publicEmail).trim() : null;
			if (publicEmail && !z.string().email().safeParse(publicEmail).success) {
				return json({ error: 'Email public invalide' }, { status: 400 });
			}
			data.publicEmail = publicEmail;
		}
		if (Object.keys(data).length === 0) {
			return json({ error: 'Aucune donnée à mettre à jour' }, { status: 400 });
		}

		await prisma.user.update({ where: { id }, data });
		await logDetailedAdminAction(
			auth.user.id,
			'UPDATE_PROFILE',
			id,
			oldUser,
			data,
			getClientAddress()
		).catch(() => {});

		return json({ success: true });
	} catch (err) {
		console.error('Error in POST /admin/users/[id]/update-profile:', err);
		return json({ error: 'Impossible de mettre à jour le profil' }, { status: 500 });
	}
};

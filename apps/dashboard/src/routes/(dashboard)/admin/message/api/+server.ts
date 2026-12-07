import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { prisma } from '@plinkk/prisma';
import { requireAdminApi } from '$lib/server/adminApi';
import { logAdminAction } from '$lib/adminLogger';

export const GET: RequestHandler = async ({ locals }) => {
	const auth = await requireAdminApi(locals, 'MANAGE_ANNOUNCEMENTS');
	if (!auth.ok) return auth.response;

	try {
		const messages = await prisma.announcement.findMany({
			orderBy: { createdAt: 'desc' }
		});
		return json({
			messages: messages.map((m) => ({
				...m,
				createdAt: m.createdAt.toISOString(),
				startAt: m.startAt ? m.startAt.toISOString() : null,
				endAt: m.endAt ? m.endAt.toISOString() : null
			}))
		});
	} catch (err) {
		console.error('Error in GET /admin/message/api:', err);
		return json({ error: 'Impossible de charger les annonces' }, { status: 500 });
	}
};

export const POST: RequestHandler = async ({ locals, request, getClientAddress }) => {
	const auth = await requireAdminApi(locals, 'MANAGE_ANNOUNCEMENTS');
	if (!auth.ok) return auth.response;

	try {
		const body = (await request.json().catch(() => ({}))) as {
			id?: string;
			text?: string;
			level?: string;
			displayType?: string;
			platform?: string;
			dismissible?: boolean;
			global?: boolean;
			startAt?: string | null;
			endAt?: string | null;
			targetRoles?: string[];
			targetUserIds?: string[];
		};

		if (!body.text || !body.text.trim()) {
			return json({ error: 'Texte requis' }, { status: 400 });
		}

		const data = {
			text: body.text.trim(),
			level: body.level || 'info',
			displayType: body.displayType || 'banner',
			platform: body.platform || 'dashboard',
			dismissible: body.dismissible !== false,
			global: body.global !== false,
			startAt: body.startAt ? new Date(body.startAt) : null,
			endAt: body.endAt ? new Date(body.endAt) : null,
			targetRoles: Array.isArray(body.targetRoles) ? body.targetRoles : [],
			targetUserIds: Array.isArray(body.targetUserIds) ? body.targetUserIds : []
		};

		const saved = body.id
			? await prisma.announcement.update({ where: { id: body.id }, data })
			: await prisma.announcement.create({ data });

		await logAdminAction(
			auth.user.id,
			body.id ? 'UPDATE_ANNOUNCEMENT' : 'CREATE_ANNOUNCEMENT',
			saved.id,
			{ text: data.text },
			getClientAddress()
		).catch(() => {});

		return json({ message: saved });
	} catch (err) {
		console.error('Error in POST /admin/message/api:', err);
		return json({ error: "Impossible d'enregistrer l'annonce" }, { status: 500 });
	}
};

export const DELETE: RequestHandler = async ({ locals, url, getClientAddress }) => {
	const auth = await requireAdminApi(locals, 'MANAGE_ANNOUNCEMENTS');
	if (!auth.ok) return auth.response;

	const id = url.searchParams.get('id');
	if (!id) return json({ error: 'ID requis' }, { status: 400 });

	try {
		await prisma.announcement.delete({ where: { id } });
		await logAdminAction(auth.user.id, 'DELETE_ANNOUNCEMENT', id, null, getClientAddress()).catch(
			() => {}
		);
		return json({ success: true });
	} catch (err) {
		console.error('Error in DELETE /admin/message/api:', err);
		return json({ error: "Impossible de supprimer l'annonce" }, { status: 500 });
	}
};

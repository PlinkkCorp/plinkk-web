import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { prisma } from '@plinkk/prisma';
import { requireAdminApi } from '$lib/server/adminApi';
import { logAdminAction } from '$lib/adminLogger';

export const POST: RequestHandler = async ({ locals, request, getClientAddress }) => {
	const auth = await requireAdminApi(locals, 'MANAGE_MAINTENANCE');
	if (!auth.ok) return auth.response;

	try {
		const body = (await request.json().catch(() => ({}))) as {
			global?: boolean;
			reason?: string;
			scheduledEnd?: string | null;
			allowedRoles?: string[];
			allowedIps?: string[];
		};

		const existing = await prisma.maintenance.findFirst();
		const data = {
			global: Boolean(body.global),
			reason: body.reason?.trim() || null,
			scheduledEnd: body.scheduledEnd ? new Date(body.scheduledEnd) : null,
			allowedRoles: Array.isArray(body.allowedRoles) ? body.allowedRoles : [],
			allowedIps: Array.isArray(body.allowedIps) ? body.allowedIps : []
		};

		if (existing) {
			await prisma.maintenance.update({ where: { id: existing.id }, data });
		} else {
			await prisma.maintenance.create({ data });
		}

		await logAdminAction(
			auth.user.id,
			'UPDATE_MAINTENANCE',
			undefined,
			{ global: data.global },
			getClientAddress()
		).catch(() => {});

		return json({ success: true });
	} catch (err) {
		console.error('Error in POST /api/admin/maintenance:', err);
		return json({ error: 'Impossible de mettre à jour la maintenance' }, { status: 500 });
	}
};

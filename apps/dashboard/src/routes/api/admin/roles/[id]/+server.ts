import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { prisma } from '@plinkk/prisma';
import { requireAdminApi } from '$lib/server/adminApi';
import { logAdminAction } from '$lib/adminLogger';

const updateHandler: RequestHandler = async ({ locals, params, request, getClientAddress }) => {
	const auth = await requireAdminApi(locals, 'MANAGE_ROLES');
	if (!auth.ok) return auth.response;

	const { id } = params;
	try {
		const body = (await request.json().catch(() => ({}))) as {
			name?: string;
			color?: string | null;
			priority?: number;
			isStaff?: boolean;
			maxPlinkks?: number;
			maxThemes?: number;
			maxRedirects?: number;
			permissions?: string[];
		};

		const role = await prisma.role.update({
			where: { id },
			data: {
				...(body.name !== undefined ? { name: body.name.trim() } : {}),
				...(body.color !== undefined ? { color: body.color || null } : {}),
				...(body.priority !== undefined ? { priority: Number(body.priority) || 0 } : {}),
				...(body.isStaff !== undefined ? { isStaff: Boolean(body.isStaff) } : {}),
				...(body.maxPlinkks !== undefined ? { maxPlinkks: Number(body.maxPlinkks) } : {}),
				...(body.maxThemes !== undefined ? { maxThemes: Number(body.maxThemes) } : {}),
				...(body.maxRedirects !== undefined ? { maxRedirects: Number(body.maxRedirects) } : {})
			}
		});

		if (Array.isArray(body.permissions)) {
			await prisma.rolePermission.deleteMany({ where: { roleId: id } });
			if (body.permissions.length > 0) {
				await prisma.rolePermission.createMany({
					data: body.permissions.map((permissionKey) => ({ roleId: id, permissionKey }))
				});
			}
		}

		await logAdminAction(
			auth.user.id,
			'UPDATE_ROLE_DEFINITION',
			id,
			{ name: role.name },
			getClientAddress()
		).catch(() => {});

		return json({ role });
	} catch (err) {
		console.error('Error in PATCH/PUT /api/admin/roles/[id]:', err);
		return json({ error: 'Impossible de mettre à jour le rôle' }, { status: 500 });
	}
};

export const PATCH = updateHandler;
export const PUT = updateHandler;

export const DELETE: RequestHandler = async ({ locals, params, getClientAddress }) => {
	const auth = await requireAdminApi(locals, 'MANAGE_ROLES');
	if (!auth.ok) return auth.response;

	const { id } = params;
	try {
		await prisma.role.delete({ where: { id } });
		await logAdminAction(auth.user.id, 'DELETE_ROLE', id, null, getClientAddress()).catch(() => {});
		return json({ success: true });
	} catch (err) {
		console.error('Error in DELETE /api/admin/roles/[id]:', err);
		return json({ error: 'Impossible de supprimer le rôle' }, { status: 500 });
	}
};

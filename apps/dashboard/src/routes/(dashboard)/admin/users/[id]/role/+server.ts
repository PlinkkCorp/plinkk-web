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
			roleId?: string | null;
			role?: string | { id?: string } | null;
		};
		const rawRoleId =
			body.roleId !== undefined
				? body.roleId
				: typeof body.role === 'string'
					? body.role
					: body.role?.id;

		const oldUser = await prisma.user.findUnique({
			where: { id },
			select: { id: true, role: { select: { name: true } } }
		});
		if (!oldUser) return json({ error: 'Utilisateur introuvable' }, { status: 404 });

		let nextRoleId: string | null = null;
		let nextRoleName: string | null = null;

		if (rawRoleId) {
			const roleObj = await prisma.role.findFirst({
				where: { OR: [{ id: rawRoleId }, { name: rawRoleId }] }
			});
			if (!roleObj) return json({ error: 'Rôle invalide' }, { status: 400 });
			nextRoleId = roleObj.id;
			nextRoleName = roleObj.name;
		}

		await prisma.user.update({
			where: { id },
			data: { roleId: nextRoleId }
		});

		await logDetailedAdminAction(
			auth.user.id,
			'UPDATE_ROLE',
			id,
			{ role: oldUser.role?.name || null },
			{ role: nextRoleName },
			getClientAddress()
		).catch(() => {});

		return json({ success: true });
	} catch (err) {
		console.error('Error in POST /admin/users/[id]/role:', err);
		return json({ error: 'Impossible de mettre à jour le rôle' }, { status: 500 });
	}
};

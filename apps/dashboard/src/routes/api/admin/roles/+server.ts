import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { prisma } from '@plinkk/prisma';
import { requireAdminApi } from '$lib/server/adminApi';
import { logAdminAction } from '$lib/adminLogger';

export const POST: RequestHandler = async ({ locals, request, getClientAddress }) => {
	const auth = await requireAdminApi(locals, 'MANAGE_ROLES');
	if (!auth.ok) return auth.response;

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

		const name = body.name?.trim();
		if (!name) return json({ error: 'Nom du rôle requis' }, { status: 400 });

		const role = await prisma.role.create({
			data: {
				name,
				color: body.color || null,
				priority: Number(body.priority) || 0,
				isStaff: Boolean(body.isStaff),
				maxPlinkks: Number(body.maxPlinkks) ?? 1,
				maxThemes: Number(body.maxThemes) ?? 0,
				maxRedirects: Number(body.maxRedirects) ?? 5,
				permissions: Array.isArray(body.permissions)
					? {
							create: body.permissions.map((permissionKey) => ({ permissionKey }))
						}
					: undefined
			}
		});

		await logAdminAction(auth.user.id, 'CREATE_ROLE', role.id, { name }, getClientAddress()).catch(
			() => {}
		);

		return json({ role });
	} catch (err) {
		console.error('Error in POST /api/admin/roles:', err);
		return json({ error: 'Impossible de créer le rôle' }, { status: 500 });
	}
};

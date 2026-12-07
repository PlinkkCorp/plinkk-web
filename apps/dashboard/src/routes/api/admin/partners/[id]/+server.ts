import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { prisma } from '@plinkk/prisma';
import { requireAdminApi } from '$lib/server/adminApi';
import { logAdminAction } from '$lib/adminLogger';

const updateHandler: RequestHandler = async ({ locals, params, request, getClientAddress }) => {
	const auth = await requireAdminApi(locals, 'VIEW_ADMIN');
	if (!auth.ok) return auth.response;

	const { id } = params;
	try {
		const body = (await request.json().catch(() => ({}))) as {
			name?: string;
			description?: string;
			url?: string;
			websiteUrl?: string;
			order?: number;
			isActive?: boolean;
			userId?: string | null;
		};

		const rawUrl =
			body.url !== undefined || body.websiteUrl !== undefined
				? (body.url ?? body.websiteUrl ?? '').trim()
				: undefined;
		if (rawUrl) {
			try {
				const parsed = new URL(rawUrl);
				if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
					return json({ error: 'URL invalide (http/https requis)' }, { status: 400 });
				}
			} catch {
				return json({ error: 'URL invalide' }, { status: 400 });
			}
		}

		const partner = await prisma.partner.update({
			where: { id },
			data: {
				...(body.name !== undefined ? { name: body.name.trim() } : {}),
				...(body.description !== undefined ? { description: body.description.trim() } : {}),
				...(rawUrl !== undefined ? { url: rawUrl || null } : {}),
				...(body.order !== undefined ? { order: Number(body.order) || 0 } : {}),
				...(body.isActive !== undefined ? { isActive: Boolean(body.isActive) } : {}),
				...(body.userId !== undefined ? { userId: body.userId || null } : {})
			}
		});

		await logAdminAction(
			auth.user.id,
			'UPDATE_PARTNER',
			id,
			{ name: partner.name },
			getClientAddress()
		).catch(() => {});

		return json({ partner });
	} catch (err) {
		console.error('Error in PUT/PATCH /api/admin/partners/[id]:', err);
		return json({ error: 'Impossible de mettre à jour le partenaire' }, { status: 500 });
	}
};

export const PUT = updateHandler;
export const PATCH = updateHandler;

export const DELETE: RequestHandler = async ({ locals, params, getClientAddress }) => {
	const auth = await requireAdminApi(locals, 'VIEW_ADMIN');
	if (!auth.ok) return auth.response;

	const { id } = params;
	try {
		await prisma.partner.delete({ where: { id } });
		await logAdminAction(auth.user.id, 'DELETE_PARTNER', id, null, getClientAddress()).catch(
			() => {}
		);
		return json({ success: true });
	} catch (err) {
		console.error('Error in DELETE /api/admin/partners/[id]:', err);
		return json({ error: 'Impossible de supprimer le partenaire' }, { status: 500 });
	}
};

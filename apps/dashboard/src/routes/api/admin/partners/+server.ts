import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { prisma } from '@plinkk/prisma';
import { requireAdminApi } from '$lib/server/adminApi';
import { logAdminAction } from '$lib/adminLogger';

export const POST: RequestHandler = async ({ locals, request, getClientAddress }) => {
	const auth = await requireAdminApi(locals, 'VIEW_ADMIN');
	if (!auth.ok) return auth.response;

	try {
		const body = (await request.json().catch(() => ({}))) as {
			name?: string;
			description?: string;
			websiteUrl?: string;
			url?: string;
		};
		const name = body.name?.trim();
		if (!name) return json({ error: 'Nom requis' }, { status: 400 });

		const partner = await prisma.partner.create({
			data: {
				name,
				description: body.description?.trim() || '',
				url: (body.websiteUrl || body.url || '').trim() || null
			}
		});
		await logAdminAction(
			auth.user.id,
			'CREATE_PARTNER',
			partner.id,
			{ name },
			getClientAddress()
		).catch(() => {});

		return json({ partner });
	} catch (err) {
		console.error('Error in POST /api/admin/partners:', err);
		return json({ error: 'Impossible de créer le partenaire' }, { status: 500 });
	}
};

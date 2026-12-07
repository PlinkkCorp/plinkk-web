import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { prisma } from '@plinkk/prisma';
import { requireAdminApi } from '$lib/server/adminApi';
import { logAdminAction } from '$lib/adminLogger';

export const POST: RequestHandler = async ({ locals, params, request, getClientAddress }) => {
	const auth = await requireAdminApi(locals, 'VIEW_ADMIN');
	if (!auth.ok) return auth.response;

	const { id } = params;
	try {
		const body = (await request.json().catch(() => ({}))) as {
			title?: string;
			description?: string;
			actionUrl?: string;
			isActive?: boolean;
		};
		const title = body.title?.trim();
		if (!title) return json({ error: 'Titre requis' }, { status: 400 });

		const actionUrl = body.actionUrl?.trim() || '';
		if (actionUrl) {
			try {
				const parsed = new URL(actionUrl);
				if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
					return json({ error: "URL d'action invalide (http/https requis)" }, { status: 400 });
				}
			} catch {
				return json({ error: "URL d'action invalide" }, { status: 400 });
			}
		}

		const quest = await prisma.partnerQuest.create({
			data: {
				partnerId: id,
				title,
				description: body.description?.trim() || '',
				actionUrl,
				isActive: body.isActive !== false
			}
		});

		await logAdminAction(
			auth.user.id,
			'CREATE_PARTNER_QUEST',
			quest.id,
			{ partnerId: id, title },
			getClientAddress()
		).catch(() => {});

		return json({ quest });
	} catch (err) {
		console.error('Error in POST /api/admin/partners/[id]/quests:', err);
		return json({ error: "Impossible d'ajouter la quête" }, { status: 500 });
	}
};

import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { requireAdminApi } from '$lib/server/adminApi';
import { emailQueueService } from '../../../../../../../services/emailQueueService';

export const POST: RequestHandler = async ({ locals, params }) => {
	const auth = await requireAdminApi(locals, 'SEND_EMAILS');
	if (!auth.ok) return auth.response;

	try {
		const cancelled = await emailQueueService.cancel(params.id);
		if (!cancelled) {
			return json({ error: 'Email non trouvé ou déjà traité' }, { status: 404 });
		}
		return json({ success: true });
	} catch (err) {
		console.error('Error in POST /admin/emails/queue/cancel/[id]:', err);
		return json({ error: "Impossible d'annuler l'email" }, { status: 500 });
	}
};

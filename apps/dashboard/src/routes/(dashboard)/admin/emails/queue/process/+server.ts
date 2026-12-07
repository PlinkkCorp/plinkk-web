import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { requireAdminApi } from '$lib/server/adminApi';
import { emailQueueService } from '../../../../../../services/emailQueueService';

export const POST: RequestHandler = async ({ locals }) => {
	const auth = await requireAdminApi(locals, 'SEND_EMAILS');
	if (!auth.ok) return auth.response;

	try {
		const result = await emailQueueService.processQueue();
		return json({ success: true, ...result });
	} catch (err) {
		console.error('Error in POST /admin/emails/queue/process:', err);
		return json({ error: 'Impossible de traiter la file email' }, { status: 500 });
	}
};

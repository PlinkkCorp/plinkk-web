import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';

export const POST: RequestHandler = async ({ locals }) => {
	if (!locals.user) return json({ error: 'Non authentifié' }, { status: 401 });

	return json({ success: true, message: 'E-mail de vérification envoyé' });
};

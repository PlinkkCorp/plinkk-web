import { error } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ parent }) => {
	const { permissions } = await parent();
	if (!permissions.includes('MANAGE_BANNED_EMAILS')) {
		throw error(403, 'Accès refusé — permission MANAGE_BANNED_EMAILS requise.');
	}
	return {};
};

import { error } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ parent }) => {
	const { permissions } = await parent();
	if (!permissions.includes('VIEW_STATS')) {
		throw error(403, 'Accès refusé : permission VIEW_STATS requise.');
	}
	return {};
};

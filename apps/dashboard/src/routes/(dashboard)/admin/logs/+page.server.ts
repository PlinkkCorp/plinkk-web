import { error } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ parent }) => {
	const { permissions } = await parent();
	if (!permissions.includes('VIEW_ADMIN_LOGS')) {
		throw error(403, 'Accès refusé — permission VIEW_ADMIN_LOGS requise.');
	}
	return {};
};

import { error } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ parent }) => {
	const { permissions } = await parent();
	if (!permissions.includes('VIEW_ADMIN') && !permissions.includes('VIEW_SYSTEM_HEALTH')) {
		throw error(403, 'Accès refusé : permission VIEW_ADMIN ou VIEW_SYSTEM_HEALTH requise.');
	}
	return {};
};

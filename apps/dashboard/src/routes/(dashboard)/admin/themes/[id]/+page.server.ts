import { error } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { getThemeById } from '../../../../../services/themeService';

export const load: PageServerLoad = async ({ parent, params }) => {
	const { permissions } = await parent();
	if (!permissions.includes('VIEW_ADMIN') && !permissions.includes('MANAGE_THEMES')) {
		throw error(403, 'Accès refusé — permission VIEW_ADMIN requise.');
	}

	const t = await getThemeById(params.id);
	if (!t) {
		throw error(404, 'Thème introuvable');
	}

	return {
		theme: t
	};
};

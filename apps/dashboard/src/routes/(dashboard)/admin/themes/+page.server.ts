import { error } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import {
	getSubmittedThemes,
	getApprovedThemes,
	getArchivedThemes,
	getRejectedThemes
} from '../../../../services/themeService';

export const load: PageServerLoad = async ({ parent }) => {
	const { permissions } = await parent();
	if (!permissions.includes('VIEW_ADMIN') && !permissions.includes('MANAGE_THEMES')) {
		throw error(403, 'Accès refusé — permission VIEW_ADMIN requise.');
	}

	const [submitted, approved, archived, rejected] = await Promise.all([
		getSubmittedThemes(),
		getApprovedThemes(),
		getArchivedThemes(),
		getRejectedThemes()
	]);

	const approvedWithPending = approved.filter((t) => t.pendingUpdate);
	const approvedFiltered = approved.filter((t) => !t.pendingUpdate);
	const submittedNormalized = submitted.map((s) => ({
		...s,
		pendingUpdate: false,
		pendingUpdateAt: null as Date | null
	}));
	const mergedSubmitted = [...submittedNormalized, ...approvedWithPending];

	const serialize = <T extends { updatedAt: Date; pendingUpdateAt?: Date | null }>(list: T[]) =>
		list.map((t) => ({
			...t,
			updatedAt: t.updatedAt.toISOString(),
			pendingUpdateAt: t.pendingUpdateAt ? t.pendingUpdateAt.toISOString() : null
		}));

	return {
		submitted: serialize(mergedSubmitted),
		approved: serialize(approvedFiltered),
		archived: serialize(archived),
		rejected: serialize(rejected)
	};
};

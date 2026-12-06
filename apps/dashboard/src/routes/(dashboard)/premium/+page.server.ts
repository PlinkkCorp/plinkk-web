import { redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { getUserLimits } from '@plinkk/shared';

export const load: PageServerLoad = async ({ locals, url }) => {
	if (!locals.user) {
		throw redirect(302, '/login?returnTo=/premium');
	}

	const limits = getUserLimits(locals.user);

	return {
		limits,
		paymentStatus: url.searchParams.get('payment') as 'success' | 'cancel' | null
	};
};

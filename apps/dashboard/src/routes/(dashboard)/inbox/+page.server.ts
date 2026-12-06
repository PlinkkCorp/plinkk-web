import { redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { getUserInboxItems } from '../../../services/inboxService';

export const load: PageServerLoad = async ({ locals, url }) => {
	if (!locals.user) {
		throw redirect(302, '/login?returnTo=/inbox');
	}

	const feed = await getUserInboxItems(locals.user.id, { page: 1, limit: 60, type: 'all' });

	return {
		inboxItems: feed.items.map((item) => ({
			...item,
			createdAt:
				item.createdAt instanceof Date ? item.createdAt.toISOString() : String(item.createdAt)
		})),
		inboxPagination: feed.pagination,
		openTicketId: url.searchParams.get('open') || null
	};
};

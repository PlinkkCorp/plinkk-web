import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { getBackendMetrics, resetBackendMetrics } from '@plinkk/prisma';
import { requireAdminApi } from '$lib/server/adminApi';

export const GET: RequestHandler = async ({ locals, url }) => {
	const auth = await requireAdminApi(locals, ['VIEW_ADMIN', 'VIEW_SYSTEM_HEALTH']);
	if (!auth.ok) return auth.response;

	const kind = url.searchParams.get('kind') || 'all';
	const sortBy = url.searchParams.get('sort') || 'maxMs';
	const q = (url.searchParams.get('q') || '').trim().toLowerCase();

	const snapshot = getBackendMetrics();
	let items = snapshot.aggregates;

	if (kind !== 'all') {
		items = items.filter((item) => item.kind === kind);
	}
	if (q) {
		items = items.filter((item) => item.key.toLowerCase().includes(q));
	}

	items = [...items].sort((a, b) => {
		if (sortBy === 'avgMs') return b.avgMs - a.avgMs;
		if (sortBy === 'p95Ms') return b.p95Ms - a.p95Ms;
		if (sortBy === 'count') return b.count - a.count;
		return b.maxMs - a.maxMs;
	});

	return json({
		startedAt: snapshot.startedAt,
		totalRecorded: snapshot.totalRecorded,
		items,
		recent: snapshot.recent.slice(0, 50)
	});
};

export const DELETE: RequestHandler = async ({ locals }) => {
	const auth = await requireAdminApi(locals, ['VIEW_ADMIN', 'VIEW_SYSTEM_HEALTH']);
	if (!auth.ok) return auth.response;

	resetBackendMetrics();
	return json({ success: true });
};

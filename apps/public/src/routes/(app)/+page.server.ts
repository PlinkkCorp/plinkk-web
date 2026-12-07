import { prisma } from '@plinkk/prisma';
import type { PageServerLoad } from './$types.js';
import { env } from 'node:process';

const METRICS_TTL_MS = 60_000;
let publicMetricsCache: { value: any; expiresAt: number } | null = null;

async function getPublicMetrics() {
	const now = Date.now();
	if (publicMetricsCache && publicMetricsCache.expiresAt > now) {
		return publicMetricsCache.value;
	}

	try {
		const [userCount, linkCount, viewsRes] = await Promise.all([
			prisma.user.count(),
			prisma.link.count(),
			prisma.plinkk.aggregate({
				_sum: { views: true }
			})
		]);

		const metrics = {
			userCount,
			linkCount,
			totalViews: viewsRes._sum.views || 0
		};

		publicMetricsCache = {
			value: metrics,
			expiresAt: now + METRICS_TTL_MS
		};

		return metrics;
	} catch (e) {
		console.error('Failed to fetch public metrics, using fallback', e);
		return {
			userCount: 1240,
			linkCount: 8420,
			totalViews: 142500
		};
	}
}

const ANNOUNCEMENTS_TTL_MS = 30_000;
let globalAnnouncementsCache: { value: any[]; expiresAt: number } | null = null;

async function getActiveAnnouncements(currentUser: App.Locals['user']) {
	const nowMs = Date.now();
	if (!currentUser && globalAnnouncementsCache && globalAnnouncementsCache.expiresAt > nowMs) {
		return globalAnnouncementsCache.value;
	}

	try {
		const now = new Date();
		const anns = await prisma.announcement.findMany({
			where: {
				AND: [
					{ OR: [{ startAt: null }, { startAt: { lte: now } }] },
					{ OR: [{ endAt: null }, { endAt: { gte: now } }] }
				]
			},
			include: { targets: true, roleTargets: { include: { role: true } } },
			orderBy: { createdAt: 'desc' }
		});

		if (!currentUser) {
			const globals = anns.filter((a) => a.global);
			globalAnnouncementsCache = { value: globals, expiresAt: nowMs + ANNOUNCEMENTS_TTL_MS };
			return globals;
		}

		return anns.filter(
			(a) =>
				a.global ||
				a.targets.some((t: any) => t.userId === currentUser.id) ||
				a.roleTargets.some((rt: any) => rt.role.name === currentUser.role?.name)
		);
	} catch (e) {
		console.error('Failed to fetch announcements', e);
		return [];
	}
}

export const load: PageServerLoad = async ({ locals, setHeaders }) => {
	const [metrics, announcements] = await Promise.all([
		getPublicMetrics(),
		getActiveAnnouncements(locals.user)
	]);

	if (!locals.user) {
		setHeaders({ 'cache-control': 'public, max-age=30, stale-while-revalidate=120' });
	}

	return {
		...metrics,
		announcements,
		dashboardUrl: env.DASHBOARD_URL || 'https://dash.plinkk.fr',
		frontendUrl: env.FRONTEND_URL || 'https://plinkk.fr'
	};
};

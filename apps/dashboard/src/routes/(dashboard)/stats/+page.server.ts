import { redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { prisma } from '@plinkk/prisma';
import { getUserLimits } from '@plinkk/shared';
import {
	getPlinkksByUserId,
	getSelectedPlinkk,
	formatPlinkkForView,
	formatPagesForView
} from '../../../services/plinkkService';

export const load: PageServerLoad = async ({ locals, url }) => {
	if (!locals.user) {
		throw redirect(302, '/login?returnTo=/stats');
	}

	const userId = locals.user.id;
	const qPlinkkId = url.searchParams.get('plinkkId') || '';

	const pages = await getPlinkksByUserId(userId);
	const selected = getSelectedPlinkk(pages, qPlinkkId || undefined);
	const selectedForView = formatPlinkkForView(selected);

	const now = new Date();
	const end = now;
	const start = new Date(end.getTime() - 29 * 86400000);

	const viewsDaily30d: { date: string; count: number }[] = [];
	const redirectSeries: { date: string; count: number }[] = [];
	const qrScanSeries: { date: string; count: number }[] = [];
	let totalViews = 0;
	let totalClicks = 0;
	let totalRedirectClicks = 0;
	let totalQrScans = 0;
	let qrCodes: Array<{
		id: string;
		name: string | null;
		targetUrl: string;
		scansCount: number;
		isActive: boolean;
		createdAt: string;
	}> = [];

	const qrWhere = selected ? { userId, plinkkId: selected.id } : { userId };

	const [
		viewsRows,
		selectedTotalViews,
		selectedTotalClicks,
		redirectStats,
		rawTotalRedirectClicks,
		qrScanRows,
		rawTotalQrScans,
		rawQrCodes,
		links,
		redirects
	] = await Promise.all([
		selected
			? prisma.plinkkViewDaily.findMany({
					where: { plinkkId: selected.id, date: { gte: start, lte: end } },
					select: { date: true, count: true },
					orderBy: { date: 'asc' }
				})
			: Promise.resolve([]),
		selected
			? prisma.pageStat.count({ where: { plinkkId: selected.id, eventType: 'view' } })
			: Promise.resolve(0),
		selected
			? prisma.pageStat.count({ where: { plinkkId: selected.id, eventType: 'click' } })
			: Promise.resolve(0),
		prisma.redirectClickDaily.groupBy({
			by: ['date'],
			where: {
				redirect: { userId },
				date: { gte: start, lte: end }
			},
			_sum: { count: true }
		}),
		prisma.redirect.aggregate({
			where: { userId },
			_sum: { clicks: true }
		}),
		prisma.qrCodeScan.findMany({
			where: {
				...(selected ? { plinkkId: selected.id } : { userId }),
				scannedAt: { gte: start, lte: end }
			},
			select: { scannedAt: true }
		}),
		prisma.qrCode.aggregate({ where: qrWhere, _sum: { scansCount: true } }),
		prisma.qrCode.findMany({
			where: qrWhere,
			orderBy: [{ scansCount: 'desc' }, { createdAt: 'desc' }],
			take: 100
		}),
		prisma.link.findMany({
			where: { userId },
			orderBy: { clicks: 'desc' },
			take: 100
		}),
		prisma.redirect.findMany({
			where: { userId },
			orderBy: { clicks: 'desc' },
			take: 100
		})
	]);

	if (selected) {
		const byDate = new Map<string, number>();
		for (const r of viewsRows) {
			const key = new Date(r.date).toISOString().slice(0, 10);
			byDate.set(key, Number(r.count));
		}

		for (let t = new Date(start.getTime()); t <= end; t = new Date(t.getTime() + 86400000)) {
			const key = t.toISOString().slice(0, 10);
			viewsDaily30d.push({ date: key, count: byDate.get(key) || 0 });
		}

		totalViews = selectedTotalViews;
		totalClicks = selectedTotalClicks;
	}

	const redirectByDate = new Map<string, number>();
	for (const r of redirectStats) {
		const key = new Date(r.date).toISOString().slice(0, 10);
		redirectByDate.set(key, Number(r._sum.count || 0));
	}
	for (let t = new Date(start.getTime()); t <= end; t = new Date(t.getTime() + 86400000)) {
		const key = t.toISOString().slice(0, 10);
		redirectSeries.push({ date: key, count: redirectByDate.get(key) || 0 });
	}

	totalRedirectClicks = rawTotalRedirectClicks._sum.clicks || 0;

	const qrByDate = new Map<string, number>();
	for (const row of qrScanRows) {
		const key = new Date(row.scannedAt).toISOString().slice(0, 10);
		qrByDate.set(key, (qrByDate.get(key) || 0) + 1);
	}
	for (let t = new Date(start.getTime()); t <= end; t = new Date(t.getTime() + 86400000)) {
		const key = t.toISOString().slice(0, 10);
		qrScanSeries.push({ date: key, count: qrByDate.get(key) || 0 });
	}

	totalQrScans = rawTotalQrScans._sum.scansCount || 0;
	qrCodes = rawQrCodes.map((q) => ({
		id: q.id,
		name: q.name,
		targetUrl: q.targetUrl,
		scansCount: q.scansCount,
		isActive: q.isActive,
		createdAt: q.createdAt.toISOString()
	}));

	const premiumInfo = getUserLimits(locals.user);

	return {
		plinkk: selectedForView,
		pages: formatPagesForView(pages),
		viewsDaily30d,
		totalViews,
		totalClicks,
		links: links.map((l) => ({
			id: l.id,
			title: l.name,
			url: l.url,
			clicks: l.clicks,
			categoryId: l.categoryId
		})),
		redirects: redirects.map((r) => ({
			id: r.id,
			slug: r.slug,
			targetUrl: r.targetUrl,
			clicks: r.clicks
		})),
		totalRedirectClicks,
		redirectReturns: redirectSeries,
		totalQrScans,
		qrCodes,
		qrScansDaily30d: qrScanSeries,
		isPremium: premiumInfo.isPremium,
		maxStatsDays: premiumInfo.maxStatsDays
	};
};

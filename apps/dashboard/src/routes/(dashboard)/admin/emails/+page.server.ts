import { error } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { prisma } from '@plinkk/prisma';
import { emailQuotaService } from '../../../../services/emailQuotaService';
import { emailQueueService } from '../../../../services/emailQueueService';

function currentMonth() {
	const now = new Date();
	return `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, '0')}`;
}

export const load: PageServerLoad = async ({ parent }) => {
	const { permissions } = await parent();
	if (!permissions.includes('SEND_EMAILS')) {
		throw error(403, 'Accès refusé — permission SEND_EMAILS requise.');
	}

	const [quota, history, queue, queueStats, roles, emailEnabledSetting] = await Promise.all([
		emailQuotaService.getQuota(currentMonth()),
		emailQuotaService.getHistory(),
		emailQueueService.getQueueForAdmin(),
		emailQueueService.getStats(),
		prisma.role.findMany({
			select: { id: true, name: true, isStaff: true },
			orderBy: [{ isStaff: 'desc' }, { name: 'asc' }]
		}),
		prisma.siteSetting.findUnique({ where: { key: 'email_campaigns_enabled' } })
	]);

	return {
		quota,
		history,
		queue: queue.map((q) => ({
			...q,
			scheduledFor: q.scheduledFor ? q.scheduledFor.toISOString() : null,
			sentAt: q.sentAt ? q.sentAt.toISOString() : null,
			createdAt: q.createdAt.toISOString()
		})),
		queueStats,
		roles,
		emailsEnabled: emailEnabledSetting?.value !== 'false',
		ALERT_90: emailQuotaService.ALERT_90,
		ALERT_CRITICAL: emailQuotaService.ALERT_CRITICAL
	};
};

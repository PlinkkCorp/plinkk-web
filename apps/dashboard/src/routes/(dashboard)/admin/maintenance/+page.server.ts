import { error } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { prisma } from '@plinkk/prisma';
import { getMaintenanceStatus } from '../../../../services/maintenance.service';

export const load: PageServerLoad = async ({ parent }) => {
	const { permissions } = await parent();
	if (!permissions.includes('MANAGE_MAINTENANCE')) {
		throw error(403, 'Accès refusé — permission MANAGE_MAINTENANCE requise.');
	}

	const [maintenance, roles] = await Promise.all([
		getMaintenanceStatus(),
		prisma.role.findMany({
			orderBy: { priority: 'desc' },
			select: { id: true, name: true }
		})
	]);

	return {
		maintenance: {
			...maintenance,
			scheduledStart: maintenance.scheduledStart
				? new Date(maintenance.scheduledStart).toISOString()
				: null,
			scheduledEnd: maintenance.scheduledEnd
				? new Date(maintenance.scheduledEnd).toISOString()
				: null
		},
		roles
	};
};

import { error } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { prisma } from '@plinkk/prisma';

export const load: PageServerLoad = async ({ parent }) => {
	const { permissions } = await parent();
	if (!permissions.includes('VIEW_ADMIN')) {
		throw error(403, 'Accès refusé — permission VIEW_ADMIN requise.');
	}

	const bugReports = await prisma.bugReport.findMany({
		orderBy: { createdAt: 'desc' },
		include: {
			user: { select: { id: true, userName: true, email: true, image: true } },
			conversation: {
				include: {
					messages: {
						orderBy: { createdAt: 'asc' }
					}
				}
			}
		},
		take: 100
	});

	const serialized = bugReports.map((report) => {
		const thread = [
			{
				id: `origin-${report.id}`,
				from: 'user' as const,
				message: report.message,
				userName: report.user?.userName || 'Anonyme',
				createdAt: report.createdAt.toISOString()
			},
			...(report.conversation?.messages || []).map((msg) => ({
				id: msg.id,
				from: msg.from as 'user' | 'admin',
				message: msg.message,
				userName: msg.from === 'admin' ? 'Admin' : report.user?.userName || 'Utilisateur',
				createdAt: msg.createdAt.toISOString()
			}))
		];

		return {
			id: report.id,
			message: report.message,
			status: report.status,
			createdAt: report.createdAt.toISOString(),
			user: report.user,
			thread
		};
	});

	return {
		bugReports: serialized
	};
};

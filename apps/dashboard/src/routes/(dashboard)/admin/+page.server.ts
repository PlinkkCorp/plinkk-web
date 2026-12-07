import { error } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { prisma } from '@plinkk/prisma';
import { getUserStats, findAllUsersForAdmin } from '../../../services/userService';
import { getPendingThemesPreview } from '../../../services/themeService';

export const load: PageServerLoad = async ({ parent, url }) => {
	const { permissions } = await parent();
	if (!permissions.includes('VIEW_ADMIN')) {
		throw error(403, 'Accès refusé : permission VIEW_ADMIN requise.');
	}

	const [usersRaw, totals, pendingThemes, roles, pendingBugReports] = await Promise.all([
		findAllUsersForAdmin(),
		getUserStats(),
		getPendingThemesPreview(10),
		prisma.role.findMany({ orderBy: [{ priority: 'desc' }, { name: 'asc' }] }),
		prisma.bugReport.findMany({
			where: { status: 'PENDING' },
			orderBy: { createdAt: 'desc' },
			include: { user: { select: { id: true, userName: true, email: true, image: true } } },
			take: 5
		})
	]);

	let users = usersRaw;
	try {
		const bans = await prisma.bannedEmail.findMany({ where: { revoquedAt: null } });
		const now = Date.now();
		const activeEmails = new Set(
			bans
				.filter((b) => {
					if (b.revoquedAt) return false;
					if (b.time == null || b.time < 0) return true;
					const until = new Date(b.createdAt).getTime() + b.time * 60000;
					return until > now;
				})
				.map((b) => String(b.email).toLowerCase())
		);
		users = users.filter((u) => !activeEmails.has(String(u.email).toLowerCase()));
	} catch {
		// ignore ban filter errors
	}

	const openUser = url.searchParams.get('openUser') || null;

	return {
		users: users.map((u) => ({
			...u,
			createdAt: u.createdAt.toISOString(),
			premiumUntil: u.premiumUntil ? u.premiumUntil.toISOString() : null
		})),
		totals,
		pendingThemes: pendingThemes.map((t) => ({
			...t,
			updatedAt: t.updatedAt.toISOString()
		})),
		pendingBugReports: pendingBugReports.map((b) => ({
			...b,
			createdAt: b.createdAt.toISOString(),
			updatedAt: b.updatedAt.toISOString()
		})),
		roles: roles.map((r) => ({
			id: r.id,
			name: r.name,
			priority: r.priority,
			color: r.color,
			isStaff: r.isStaff
		})),
		openUser
	};
};

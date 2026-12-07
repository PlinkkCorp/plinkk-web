import { prisma } from '@plinkk/prisma';
import type { PageServerLoad } from './$types.js';

const USERS_CACHE_TTL_MS = 60_000;
let usersDirectoryCache: {
	value: { plinkks: unknown[]; bannedEmails: Record<string, { reason: string; until: string | null }> };
	expiresAt: number;
} | null = null;

export const load: PageServerLoad = async ({ setHeaders }) => {
	const nowMs = Date.now();
	setHeaders({ 'cache-control': 'public, max-age=30, stale-while-revalidate=120' });

	if (usersDirectoryCache && usersDirectoryCache.expiresAt > nowMs) {
		return usersDirectoryCache.value;
	}

	try {
		const [plinkks, bannedEmailRows] = await Promise.all([
			prisma.plinkk.findMany({
				where: { isPublic: true },
				select: {
					id: true,
					name: true,
					slug: true,
					views: true,
					isDefault: true,
					createdAt: true,
					settings: {
						select: {
							description: true
						}
					},
					user: {
						select: {
							id: true,
							userName: true,
							name: true,
							email: true,
							image: true,
							isVerified: true,
							isPartner: true,
							isPremium: true,
							premiumUntil: true,
							showPremiumUi: true,
							cosmetics: true,
							role: { select: { id: true, name: true } }
						}
					}
				},
				orderBy: { createdAt: 'asc' }
			}),
			prisma.bannedEmail.findMany({
				where: { revoquedAt: null },
				select: { email: true, reason: true, time: true, createdAt: true }
			})
		]);

		const bannedEmailSet = new Set<string>();
		for (const ban of bannedEmailRows) {
			const isActive =
				ban.time == null ||
				ban.time < 0 ||
				new Date(ban.createdAt).getTime() + ban.time * 60000 > Date.now();
			if (isActive) {
				bannedEmailSet.add(ban.email);
			}
		}

		const safePlinkks = plinkks
			.filter((p) => !p.user?.email || !bannedEmailSet.has(p.user.email))
			.map((p) => ({
				...p,
				user: p.user ? (({ email: _email, ...rest }) => rest)(p.user) : null
			}));

		const payload = {
			plinkks: JSON.parse(JSON.stringify(safePlinkks)),
			bannedEmails: {}
		};
		usersDirectoryCache = { value: payload, expiresAt: nowMs + USERS_CACHE_TTL_MS };
		return payload;
	} catch (e) {
		console.error('Failed to fetch public users, using fallback', e);
		return {
			plinkks: [],
			bannedEmails: {}
		};
	}
};

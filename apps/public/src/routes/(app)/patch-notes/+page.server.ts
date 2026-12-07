import type { PageServerLoad } from './$types.js';
import { prisma } from '@plinkk/prisma';

const PATCHNOTES_CACHE_TTL_MS = 60_000;
let patchNotesCache: { value: { patchNotes: unknown[] }; expiresAt: number } | null = null;

export const load: PageServerLoad = async ({ setHeaders }) => {
	setHeaders({ 'cache-control': 'public, max-age=60, stale-while-revalidate=300' });
	const nowMs = Date.now();
	if (patchNotesCache && patchNotesCache.expiresAt > nowMs) {
		return patchNotesCache.value;
	}

	try {
		const patchNotes = await prisma.patchNote.findMany({
			where: { isPublished: true },
			include: { createdBy: { select: { id: true, name: true, image: true } } },
			orderBy: { publishedAt: 'desc' }
		});

		const payload = {
			patchNotes: JSON.parse(JSON.stringify(patchNotes))
		};
		patchNotesCache = { value: payload, expiresAt: nowMs + PATCHNOTES_CACHE_TTL_MS };
		return payload;
	} catch (e) {
		console.error('Failed to fetch patch notes, using fallback', e);
		return {
			patchNotes: []
		};
	}
};

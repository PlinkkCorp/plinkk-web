import type { PageServerLoad } from './$types.js';
import { prisma } from '@plinkk/prisma';

export const load: PageServerLoad = async () => {
	try {
		const patchNotes = await prisma.patchNote.findMany({
			where: { isPublished: true },
			include: { createdBy: { select: { id: true, name: true, image: true } } },
			orderBy: { publishedAt: 'desc' }
		});

		return {
			patchNotes: JSON.parse(JSON.stringify(patchNotes))
		};
	} catch (e) {
		console.error('Failed to fetch patch notes, using fallback', e);
		return {
			patchNotes: []
		};
	}
};

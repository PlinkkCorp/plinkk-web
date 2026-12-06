import { error } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { prisma } from '@plinkk/prisma';

const PATCHNOTE_PERMS = [
	'CREATE_PATCHNOTES',
	'EDIT_PATCHNOTES',
	'PUBLISH_PATCHNOTES',
	'DELETE_PATCHNOTES'
];

export const load: PageServerLoad = async ({ parent }) => {
	const { permissions } = await parent();
	if (!PATCHNOTE_PERMS.some((p) => permissions.includes(p))) {
		throw error(403, 'Accès refusé — permissions patchnotes requises.');
	}

	const patchNotes = await prisma.patchNote.findMany({
		include: { createdBy: { select: { id: true, userName: true } } },
		orderBy: { publishedAt: { sort: 'desc', nulls: 'last' } }
	});

	return {
		patchNotes: patchNotes.map((p) => ({
			...p,
			createdAt: p.createdAt.toISOString(),
			updatedAt: p.updatedAt.toISOString(),
			publishedAt: p.publishedAt ? p.publishedAt.toISOString() : null
		}))
	};
};

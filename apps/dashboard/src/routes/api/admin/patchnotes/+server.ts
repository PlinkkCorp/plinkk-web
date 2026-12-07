import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { prisma } from '@plinkk/prisma';
import { requireAdminApi } from '$lib/server/adminApi';
import { logAdminAction } from '$lib/adminLogger';

export const POST: RequestHandler = async ({ locals, request, getClientAddress }) => {
	const auth = await requireAdminApi(locals, 'CREATE_PATCHNOTES');
	if (!auth.ok) return auth.response;

	try {
		const body = (await request.json().catch(() => ({}))) as {
			title?: string;
			version?: string;
			content?: string;
			isPublished?: boolean;
			notifyEveryone?: boolean;
		};
		const title = body.title?.trim();
		const content = body.content?.trim();
		const version = body.version?.trim() || '1.0.0';
		if (!title || !content) {
			return json({ error: 'Titre et contenu requis' }, { status: 400 });
		}

		const isPublished = Boolean(body.isPublished) && auth.permissions.has('PUBLISH_PATCHNOTES');
		const patchNote = await prisma.patchNote.create({
			data: {
				title,
				version,
				content,
				isPublished,
				publishedAt: isPublished ? new Date() : null,
				createdById: auth.user.id
			}
		});

		await logAdminAction(
			auth.user.id,
			'CREATE_PATCHNOTE',
			patchNote.id,
			{ title, isPublished },
			getClientAddress()
		).catch(() => {});

		return json({ patchNote });
	} catch (err) {
		console.error('Error in POST /api/admin/patchnotes:', err);
		return json({ error: 'Impossible de créer la patch note' }, { status: 500 });
	}
};

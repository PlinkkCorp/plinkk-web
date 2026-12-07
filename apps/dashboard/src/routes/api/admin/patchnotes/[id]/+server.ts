import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { prisma } from '@plinkk/prisma';
import { requireAdminApi } from '$lib/server/adminApi';
import { logAdminAction } from '$lib/adminLogger';

const updateHandler: RequestHandler = async ({ locals, params, request, getClientAddress }) => {
	const auth = await requireAdminApi(locals, ['EDIT_PATCHNOTES', 'PUBLISH_PATCHNOTES']);
	if (!auth.ok) return auth.response;

	const { id } = params;
	try {
		const body = (await request.json().catch(() => ({}))) as {
			title?: string;
			content?: string;
			isPublished?: boolean;
		};

		const existing = await prisma.patchNote.findUnique({ where: { id } });
		if (!existing) return json({ error: 'Patch note introuvable' }, { status: 404 });

		const nextPublished =
			body.isPublished !== undefined && auth.permissions.has('PUBLISH_PATCHNOTES')
				? Boolean(body.isPublished)
				: existing.isPublished;

		const patchNote = await prisma.patchNote.update({
			where: { id },
			data: {
				...(body.title !== undefined ? { title: body.title.trim() } : {}),
				...(body.content !== undefined ? { content: body.content.trim() } : {}),
				isPublished: nextPublished,
				publishedAt: nextPublished ? existing.publishedAt || new Date() : null
			}
		});

		await logAdminAction(
			auth.user.id,
			'UPDATE_PATCHNOTE',
			id,
			{ title: patchNote.title, isPublished: patchNote.isPublished },
			getClientAddress()
		).catch(() => {});

		return json({ patchNote });
	} catch (err) {
		console.error('Error in PUT/PATCH /api/admin/patchnotes/[id]:', err);
		return json({ error: 'Impossible de mettre à jour la patch note' }, { status: 500 });
	}
};

export const PUT = updateHandler;
export const PATCH = updateHandler;

export const DELETE: RequestHandler = async ({ locals, params, getClientAddress }) => {
	const auth = await requireAdminApi(locals, 'DELETE_PATCHNOTES');
	if (!auth.ok) return auth.response;

	const { id } = params;
	try {
		await prisma.patchNote.delete({ where: { id } });
		await logAdminAction(auth.user.id, 'DELETE_PATCHNOTE', id, null, getClientAddress()).catch(
			() => {}
		);
		return json({ success: true });
	} catch (err) {
		console.error('Error in DELETE /api/admin/patchnotes/[id]:', err);
		return json({ error: 'Impossible de supprimer la patch note' }, { status: 500 });
	}
};

import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { prisma } from '@plinkk/prisma';
import { requireAdminApi } from '$lib/server/adminApi';
import { logAdminAction } from '$lib/adminLogger';

export const GET: RequestHandler = async ({ locals }) => {
	const auth = await requireAdminApi(locals, 'MANAGE_BANNED_EMAILS');
	if (!auth.ok) return auth.response;

	try {
		const bans = await prisma.bannedSlug.findMany({
			orderBy: { createdAt: 'desc' }
		});
		return json({
			bans: bans.map((b) => ({
				...b,
				id: b.slug,
				createdAt: b.createdAt.toISOString()
			}))
		});
	} catch (err) {
		console.error('Error in GET /api/bans:', err);
		return json({ error: 'Impossible de charger les slugs bannis' }, { status: 500 });
	}
};

export const POST: RequestHandler = async ({ locals, request, getClientAddress }) => {
	const auth = await requireAdminApi(locals, 'MANAGE_BANNED_EMAILS');
	if (!auth.ok) return auth.response;

	try {
		const body = (await request.json().catch(() => ({}))) as { slug?: string; reason?: string };
		const slug = body.slug?.trim().toLowerCase();
		if (!slug) return json({ error: 'Slug requis' }, { status: 400 });

		const ban = await prisma.bannedSlug.create({
			data: { slug, reason: body.reason?.trim() || null }
		});
		await logAdminAction(auth.user.id, 'BAN_SLUG', slug, { slug }, getClientAddress()).catch(
			() => {}
		);

		return json({ ban });
	} catch (err) {
		console.error('Error in POST /api/bans:', err);
		return json({ error: 'Impossible de bannir ce slug' }, { status: 500 });
	}
};

export const DELETE: RequestHandler = async ({ locals, url, getClientAddress }) => {
	const auth = await requireAdminApi(locals, 'MANAGE_BANNED_EMAILS');
	if (!auth.ok) return auth.response;

	const slug = url.searchParams.get('id') || url.searchParams.get('slug');
	if (!slug) return json({ error: 'Slug requis' }, { status: 400 });

	try {
		await prisma.bannedSlug.delete({ where: { slug } });
		await logAdminAction(auth.user.id, 'UNBAN_SLUG', slug, null, getClientAddress()).catch(
			() => {}
		);
		return json({ success: true });
	} catch (err) {
		console.error('Error in DELETE /api/bans:', err);
		return json({ error: 'Impossible de révoquer le slug' }, { status: 500 });
	}
};

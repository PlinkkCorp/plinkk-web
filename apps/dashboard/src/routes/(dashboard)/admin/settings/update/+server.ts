import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { prisma } from '@plinkk/prisma';
import { requireAdminApi } from '$lib/server/adminApi';
import { logAdminAction } from '$lib/adminLogger';

const ALLOWED_KEYS = [
	'discord_webhook_patchnotes',
	'discord_webhook_quota_alerts',
	'discord_alerts_enabled',
	'email_economy_mode_enabled'
];

export const POST: RequestHandler = async ({ locals, request, getClientAddress }) => {
	const auth = await requireAdminApi(locals, 'MANAGE_SITE_SETTINGS');
	if (!auth.ok) return auth.response;

	try {
		const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
		for (const key of ALLOWED_KEYS) {
			if (key in body) {
				const value = String(body[key] ?? '').trim();
				await prisma.siteSetting.upsert({
					where: { key },
					create: { key, value },
					update: { value }
				});
			}
		}

		await logAdminAction(
			auth.user.id,
			'UPDATE_SITE_SETTINGS',
			undefined,
			{ keys: Object.keys(body).filter((k) => ALLOWED_KEYS.includes(k)) },
			getClientAddress()
		).catch(() => {});

		return json({ success: true });
	} catch (err) {
		console.error('Error in POST /admin/settings/update:', err);
		return json({ error: 'Impossible de sauvegarder les paramètres' }, { status: 500 });
	}
};

import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { prisma } from '@plinkk/prisma';
import { requireAdminApi } from '$lib/server/adminApi';
import { logAdminAction } from '$lib/adminLogger';

const ALLOWED_WEBHOOK_HOSTS = new Set(['discord.com', 'discordapp.com']);
const DISCORD_WEBHOOK_PATH_REGEX = /^\/api\/webhooks\/([0-9]{10,25})\/([A-Za-z0-9_-]{20,120})$/;

function getSafeDiscordWebhookUrl(rawUrl: string): string | null {
	try {
		const parsed = new URL(rawUrl);
		if (parsed.protocol !== 'https:' || !ALLOWED_WEBHOOK_HOSTS.has(parsed.hostname)) {
			return null;
		}
		const match = parsed.pathname.match(DISCORD_WEBHOOK_PATH_REGEX);
		if (!match) return null;
		return `https://${parsed.hostname}/api/webhooks/${match[1]}/${match[2]}`;
	} catch {
		return null;
	}
}

export const POST: RequestHandler = async ({ locals, request, getClientAddress }) => {
	const auth = await requireAdminApi(locals, 'MANAGE_SITE_SETTINGS');
	if (!auth.ok) return auth.response;

	try {
		const body = (await request.json().catch(() => ({}))) as { type?: 'patchnotes' | 'quota_alerts' };
		const type = body.type;
		if (type !== 'patchnotes' && type !== 'quota_alerts') {
			return json({ error: 'Type de webhook invalide' }, { status: 400 });
		}

		const settingKey =
			type === 'patchnotes' ? 'discord_webhook_patchnotes' : 'discord_webhook_quota_alerts';
		const row = await prisma.siteSetting.findUnique({ where: { key: settingKey } });
		if (!row?.value) {
			return json({ error: 'Aucune URL de webhook enregistrée' }, { status: 400 });
		}

		const safeUrl = getSafeDiscordWebhookUrl(row.value);
		if (!safeUrl) {
			return json({ error: 'URL de webhook Discord invalide' }, { status: 400 });
		}

		const testEmbed = {
			title: type === 'patchnotes' ? 'Test Webhook Patchnotes' : 'Test Webhook Alertes Quota',
			description:
				type === 'patchnotes'
					? 'Ce webhook fonctionnera pour les annonces de nouvelles versions.'
					: "Ce webhook fonctionnera pour les alertes de quota d'emails.",
			color: type === 'patchnotes' ? 0x5865f2 : 0xfbbf24,
			timestamp: new Date().toISOString(),
			footer: { text: `Plinkk Admin • Testé par ${auth.user.userName}` }
		};

		const res = await fetch(safeUrl, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ embeds: [testEmbed] })
		});

		if (!res.ok) {
			const details = await res.text().catch(() => '');
			return json({ error: 'Échec de envoi webhook', details }, { status: 400 });
		}

		await logAdminAction(
			auth.user.id,
			'TEST_DISCORD_WEBHOOK',
			type,
			{ type },
			getClientAddress()
		).catch(() => {});

		return json({ success: true });
	} catch (err) {
		console.error('Error in POST /admin/settings/test-webhook:', err);
		return json({ error: 'Erreur lors du test webhook' }, { status: 500 });
	}
};

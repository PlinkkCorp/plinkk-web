import { error } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { prisma } from '@plinkk/prisma';

export const load: PageServerLoad = async ({ parent }) => {
	const { permissions } = await parent();
	if (!permissions.includes('MANAGE_SITE_SETTINGS')) {
		throw error(403, 'Accès refusé — permission MANAGE_SITE_SETTINGS requise.');
	}

	const rows = await prisma.siteSetting.findMany({
		where: {
			key: {
				in: [
					'discord_webhook_patchnotes',
					'discord_webhook_quota_alerts',
					'discord_alerts_enabled',
					'email_economy_mode_enabled'
				]
			}
		}
	});

	const settings: Record<string, string> = {};
	for (const r of rows) {
		settings[r.key] = r.value;
	}

	return { settings };
};

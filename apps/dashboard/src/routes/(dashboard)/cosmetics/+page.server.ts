import { redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { prisma } from '@plinkk/prisma';
import { canUseGifBanner, canUseVisualEffects, getUserLimits } from '@plinkk/shared';

export const load: PageServerLoad = async ({ locals }) => {
	if (!locals.user) {
		throw redirect(302, '/login?returnTo=/cosmetics');
	}

	const userInfo = await prisma.user.findUnique({
		where: { id: locals.user.id },
		select: {
			id: true,
			isPremium: true,
			extraPlinkks: true,
			extraRedirects: true,
			extraQrCodes: true,
			cosmetics: true,
			role: true
		}
	});

	if (!userInfo) {
		throw redirect(302, '/login?returnTo=/cosmetics');
	}

	const cosmetics = userInfo.cosmetics;
	const premiumLimits = getUserLimits(userInfo);
	const bannerLocked = !canUseGifBanner(userInfo);
	const effectsLocked = !canUseVisualEffects(userInfo);

	const catalog = {
		frames: [
			{ key: 'none', label: 'Aucun', locked: false },
			{ key: 'neon', label: 'Néon', locked: false },
			{ key: 'glow', label: 'Glow', locked: effectsLocked },
			{ key: 'gold', label: 'Gold', locked: effectsLocked }
		],
		themes: [
			{ key: 'system', label: 'Système', locked: false },
			{ key: 'dark-emerald', label: 'Dark Emerald', locked: false },
			{ key: 'midnight', label: 'Midnight', locked: false },
			{ key: 'plasma', label: 'Plasma', locked: false }
		],
		effects: [
			{ key: 'none', label: 'Aucun', locked: false },
			{ key: 'sparkles', label: '✨ Paillettes', locked: effectsLocked },
			{ key: 'noise', label: '📺 Grain', locked: effectsLocked }
		],
		banners: [
			{ key: 'none', label: 'Aucune', url: '', locked: false },
			{ key: 'gradient-emerald', label: 'Dégradé Émeraude', url: '', locked: false },
			{ key: 'gradient-fuchsia', label: 'Dégradé Fuchsia', url: '', locked: false },
			{
				key: 'custom-gif',
				label: 'GIF / Image personnalisée',
				url: '',
				locked: bannerLocked,
				premium: true
			}
		]
	};

	const rawData = (cosmetics?.data as Record<string, unknown> | null) || {};
	const initial = {
		primaryColor: typeof rawData.primaryColor === 'string' ? rawData.primaryColor : '#4c1d95',
		accentColor: typeof rawData.accentColor === 'string' ? rawData.accentColor : '#0f172a',
		gradientType: typeof rawData.gradientType === 'string' ? rawData.gradientType : 'linear',
		effect: typeof rawData.effect === 'string' ? rawData.effect : 'none',
		frame: cosmetics?.frame || 'none',
		bannerUrl: cosmetics?.bannerUrl || '',
		banner: cosmetics?.banner || 'none'
	};

	return {
		catalog,
		initial,
		premiumLimits,
		bannerLocked
	};
};

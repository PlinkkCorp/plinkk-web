import { redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { prisma } from '@plinkk/prisma';

export interface OnboardingDraftData {
	displayName?: string;
	slug?: string;
	category?: string;
	bio?: string;
	accentColor?: string;
	themeIndex?: number;
	avatarUrl?: string;
	firstLinkTitle?: string;
	firstLinkUrl?: string;
	firstLinkIcon?: string;
}

export const load: PageServerLoad = async ({ locals }) => {
	const user = locals.user;
	if (!user) {
		throw redirect(302, '/login?returnTo=/onboarding');
	}

	if (user.onboardingCompleted) {
		throw redirect(302, '/');
	}

	const draft = await prisma.onboardingDraft.findUnique({
		where: { userId: user.id }
	});

	const rawData =
		draft?.data && typeof draft.data === 'object' && !Array.isArray(draft.data)
			? (draft.data as OnboardingDraftData)
			: {};

	const draftData: OnboardingDraftData = { ...rawData };

	if (!draftData.slug) {
		const existingPlinkk = await prisma.plinkk.findFirst({
			where: { userId: user.id },
			select: { slug: true },
			orderBy: { index: 'asc' }
		});
		if (existingPlinkk?.slug) {
			draftData.slug = existingPlinkk.slug;
		}
	}

	return {
		draft: draftData,
		step: Math.min(Math.max(draft?.step ?? 1, 1), 3)
	};
};

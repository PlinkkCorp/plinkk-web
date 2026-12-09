import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { prisma } from '@plinkk/prisma';
import { z } from 'zod';

const cosmeticsSchema = z.object({
	frame: z.string().max(64).optional().nullable(),
	banner: z.string().max(64).optional().nullable(),
	bannerUrl: z.string().max(512).optional().nullable(),
	data: z
		.object({
			primaryColor: z.string().max(32).optional(),
			accentColor: z.string().max(32).optional(),
			gradientType: z.string().max(32).optional(),
			effect: z.string().max(32).optional()
		})
		.optional()
});

export const POST: RequestHandler = async ({ locals, request }) => {
	if (!locals.user) return json({ error: 'Non authentifié' }, { status: 401 });

	const body = await request.json().catch(() => null);
	const parsed = cosmeticsSchema.safeParse(body);
	if (!parsed.success) {
		return json({ error: 'Données invalides' }, { status: 400 });
	}

	const { frame, banner, bannerUrl, data } = parsed.data;

	await prisma.cosmetic.upsert({
		where: { userId: locals.user.id },
		create: {
			userId: locals.user.id,
			frame: frame ?? null,
			banner: banner ?? null,
			bannerUrl: bannerUrl ?? null,
			data: data ?? {}
		},
		update: {
			frame: frame ?? null,
			banner: banner ?? null,
			bannerUrl: bannerUrl ?? null,
			data: data ?? {}
		}
	});

	return json({ success: true });
};

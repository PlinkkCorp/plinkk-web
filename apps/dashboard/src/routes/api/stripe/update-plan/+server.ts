import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { prisma } from '@plinkk/prisma';
import { z } from 'zod';

const updatePlanSchema = z.object({
	premium: z.boolean().optional(),
	plan: z.string().max(32).optional(),
	extraPlinkks: z.number().int().min(0).max(100).optional(),
	extraRedirects: z.number().int().min(0).max(100).optional(),
	extraQrCodes: z.number().int().min(0).max(100).optional()
});

export const POST: RequestHandler = async ({ locals, request }) => {
	if (!locals.user) return json({ error: 'Non authentifié' }, { status: 401 });

	const body = await request.json().catch(() => null);
	const parsed = updatePlanSchema.safeParse(body);
	if (!parsed.success) {
		return json({ error: 'Données invalides' }, { status: 400 });
	}

	const { premium, plan, extraPlinkks, extraRedirects, extraQrCodes } = parsed.data;

	await prisma.user.update({
		where: { id: locals.user.id },
		data: {
			...(premium !== undefined ? { isPremium: premium } : {}),
			...(plan !== undefined ? { premiumPlan: plan } : {}),
			...(extraPlinkks !== undefined ? { extraPlinkks } : {}),
			...(extraRedirects !== undefined ? { extraRedirects } : {}),
			...(extraQrCodes !== undefined ? { extraQrCodes } : {})
		}
	});

	return json({ success: true, message: 'Offre mise à jour !' });
};

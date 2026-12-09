import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { prisma } from '@plinkk/prisma';
import { z } from 'zod';

const premiumUiSchema = z.object({
	showPremiumUi: z.boolean()
});

export const POST: RequestHandler = async ({ locals, request }) => {
	if (!locals.user) return json({ error: 'Non authentifié' }, { status: 401 });

	const body = await request.json().catch(() => null);
	const parsed = premiumUiSchema.safeParse(body);
	if (!parsed.success) return json({ error: 'Données invalides' }, { status: 400 });

	await prisma.user.update({
		where: { id: locals.user.id },
		data: { showPremiumUi: parsed.data.showPremiumUi }
	});

	return json({ success: true });
};

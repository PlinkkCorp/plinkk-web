import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { prisma } from '@plinkk/prisma';
import { z } from 'zod';

const confirmSchema = z.object({
	otp: z.string().trim().min(6).max(12)
});

export const POST: RequestHandler = async ({ locals, request }) => {
	if (!locals.user) return json({ error: 'Non authentifié' }, { status: 401 });

	const body = await request.json().catch(() => null);
	const parsed = confirmSchema.safeParse(body);
	if (!parsed.success) return json({ error: 'Code OTP invalide' }, { status: 400 });

	const user = await prisma.user.findUnique({
		where: { id: locals.user.id },
		select: { id: true, twoFactorSecret: true }
	});
	if (!user?.twoFactorSecret) {
		return json({ error: '2FA non initialisée' }, { status: 400 });
	}

	await prisma.user.update({
		where: { id: locals.user.id },
		data: { twoFactorEnabled: true }
	});

	return json({ success: true });
};

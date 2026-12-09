import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { prisma } from '@plinkk/prisma';
import { z } from 'zod';

const emailSchema = z.object({
	email: z.string().trim().email().max(255),
	currentPassword: z.string().min(1)
});

export const POST: RequestHandler = async ({ locals, request }) => {
	if (!locals.user) return json({ error: 'Non authentifié' }, { status: 401 });

	const body = await request.json().catch(() => null);
	const parsed = emailSchema.safeParse(body);
	if (!parsed.success) return json({ error: 'Données invalides' }, { status: 400 });

	const user = await prisma.user.findUnique({
		where: { id: locals.user.id },
		select: { id: true, password: true }
	});
	if (!user?.password) return json({ error: 'Mot de passe requis' }, { status: 400 });

	const valid = await Bun.password.verify(parsed.data.currentPassword, user.password);
	if (!valid) return json({ error: 'Mot de passe incorrect' }, { status: 403 });

	const existing = await prisma.user.findUnique({
		where: { email: parsed.data.email.toLowerCase() },
		select: { id: true }
	});
	if (existing && existing.id !== locals.user.id) {
		return json({ error: 'Cet e-mail est déjà utilisé' }, { status: 409 });
	}

	await prisma.user.update({
		where: { id: locals.user.id },
		data: {
			email: parsed.data.email.toLowerCase(),
			emailVerified: false
		}
	});

	return json({ success: true });
};

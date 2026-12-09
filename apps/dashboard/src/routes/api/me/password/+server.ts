import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { prisma } from '@plinkk/prisma';
import { z } from 'zod';

const passwordSchema = z.object({
	currentPassword: z.string().min(1),
	newPassword: z.string().min(8).max(128)
});

export const POST: RequestHandler = async ({ locals, request }) => {
	if (!locals.user) return json({ error: 'Non authentifié' }, { status: 401 });

	const body = await request.json().catch(() => null);
	const parsed = passwordSchema.safeParse(body);
	if (!parsed.success) return json({ error: 'Données invalides' }, { status: 400 });

	const user = await prisma.user.findUnique({
		where: { id: locals.user.id },
		select: { id: true, password: true }
	});
	if (!user?.password) return json({ error: 'Mot de passe actuel introuvable' }, { status: 400 });

	const valid = await Bun.password.verify(parsed.data.currentPassword, user.password);
	if (!valid) return json({ error: 'Mot de passe actuel incorrect' }, { status: 403 });

	const hashed = await Bun.password.hash(parsed.data.newPassword);
	await prisma.user.update({
		where: { id: locals.user.id },
		data: { password: hashed }
	});

	return json({ success: true });
};

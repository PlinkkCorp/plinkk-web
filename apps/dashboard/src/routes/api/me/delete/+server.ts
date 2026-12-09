import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { prisma } from '@plinkk/prisma';
import { z } from 'zod';

const deleteSchema = z.object({
	password: z.string().optional(),
	otp: z.string().optional()
});

export const POST: RequestHandler = async ({ locals, request, cookies }) => {
	if (!locals.user) return json({ error: 'Non authentifié' }, { status: 401 });

	const body = await request.json().catch(() => null);
	const parsed = deleteSchema.safeParse(body);
	if (!parsed.success) return json({ error: 'Données invalides' }, { status: 400 });

	const user = await prisma.user.findUnique({
		where: { id: locals.user.id },
		select: { id: true, password: true }
	});
	if (!user) return json({ error: 'Utilisateur introuvable' }, { status: 404 });

	if (user.password && parsed.data.password) {
		const valid = await Bun.password.verify(parsed.data.password, user.password);
		if (!valid) return json({ error: 'Mot de passe incorrect' }, { status: 403 });
	}

	await prisma.user.delete({ where: { id: locals.user.id } });
	cookies.delete('plinkk-session', { path: '/' });

	return json({ success: true });
};

import { fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { prisma } from '@plinkk/prisma';
import { logUserAction } from '../../../../lib/userLogger';
import bcrypt from 'bcryptjs';

export const load: PageServerLoad = async ({ url }) => {
	const token = url.searchParams.get('token');

	if (!token) {
		throw redirect(302, '/login?error=' + encodeURIComponent('Lien invalide.'));
	}

	const magic = await prisma.magicLink.findUnique({ where: { token } });
	if (!magic || magic.expiresAt < new Date()) {
		throw redirect(302, '/login?error=' + encodeURIComponent('Lien expiré ou invalide.'));
	}

	return {
		token,
		error: url.searchParams.get('error') ?? null
	};
};

export const actions: Actions = {
	default: async ({ request, getClientAddress }) => {
		const data = await request.formData();
		const token = String(data.get('token') || '');
		const password = String(data.get('password') || '');
		const confirmPassword = String(data.get('confirmPassword') || '');

		if (!token || !password || !confirmPassword) {
			return fail(400, { error: 'Tous les champs sont requis.' });
		}

		if (password !== confirmPassword) {
			return fail(400, { error: 'Les mots de passe ne correspondent pas.' });
		}

		if (password.length < 8) {
			return fail(400, { error: 'Le mot de passe doit faire au moins 8 caractères.' });
		}

		const magic = await prisma.magicLink.findUnique({ where: { token } });
		if (!magic || magic.expiresAt < new Date()) {
			throw redirect(302, '/login?error=' + encodeURIComponent('Lien expiré ou invalide.'));
		}

		const hashedPassword = await bcrypt.hash(password, 10);

		await prisma.$transaction([
			prisma.user.update({
				where: { id: magic.userId },
				data: { password: hashedPassword, hasPassword: true, mustChangePassword: false, updatedAt: new Date() }
			}),
			prisma.magicLink.delete({ where: { token } }),
			prisma.session.deleteMany({ where: { userId: magic.userId } })
		]);

		await logUserAction(magic.userId, 'PASSWORD_RESET_SUCCESS', undefined, {}, getClientAddress());

		throw redirect(
			302,
			'/login?message=' + encodeURIComponent('Votre mot de passe a été réinitialisé.')
		);
	}
};

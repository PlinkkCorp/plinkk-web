import { redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { prisma } from '@plinkk/prisma';
import { logUserAction } from '../../../lib/userLogger';

export const load: PageServerLoad = async ({ url, getClientAddress }) => {
	const token = url.searchParams.get('token');

	if (!token) {
		throw redirect(
			302,
			'/login?error=' + encodeURIComponent('Token de vérification manquant')
		);
	}

	let magicLink;
	try {
		magicLink = await prisma.magicLink.findUnique({ where: { token } });
	} catch {
		throw redirect(
			302,
			'/login?error=' + encodeURIComponent('Une erreur est survenue lors de la vérification')
		);
	}

	if (!magicLink) {
		throw redirect(
			302,
			'/login?error=' + encodeURIComponent('Lien de vérification invalide ou expiré')
		);
	}

	if (magicLink.expiresAt < new Date()) {
		await prisma.magicLink.delete({ where: { token } }).catch(() => {});
		throw redirect(
			302,
			'/login?error=' + encodeURIComponent('Lien de vérification expiré')
		);
	}

	await prisma.user.update({
		where: { id: magicLink.userId },
		data: { emailVerified: true }
	});

	await logUserAction(magicLink.userId, 'email_verified', undefined, { token }, getClientAddress());
	await prisma.magicLink.delete({ where: { token } }).catch(() => {});

	return {
		frontendUrl: process.env.FRONTEND_URL || 'https://plinkk.fr'
	};
};

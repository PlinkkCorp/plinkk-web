import { fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { authenticator } from 'otplib';
import { prisma } from '@plinkk/prisma';
import { createUserSession } from '$lib/server/auth';
import { logUserAction } from '../../../lib/userLogger';

export const load: PageServerLoad = async ({ cookies, locals, url }) => {
	if (locals.user) {
		throw redirect(302, '/');
	}

	const totpUserId = cookies.get('plinkk-totp');
	if (!totpUserId) {
		throw redirect(302, '/login');
	}

	return {
		returnTo: url.searchParams.get('returnTo') || ''
	};
};

export const actions: Actions = {
	default: async (event) => {
		const { cookies, request, getClientAddress } = event;
		const totpUserId = cookies.get('plinkk-totp');

		if (!totpUserId) {
			throw redirect(302, '/login');
		}

		const data = await request.formData();
		const totp = String(data.get('totp') || '').replace(/\D/g, '').slice(0, 6);
		const returnTo = String(data.get('returnTo') || '');

		if (totp.length !== 6) {
			return fail(400, { error: 'Veuillez saisir un code à 6 chiffres.' });
		}

		const user = await prisma.user.findUnique({ where: { id: totpUserId } });
		if (!user || !user.twoFactorSecret) {
			cookies.delete('plinkk-totp', { path: '/' });
			throw redirect(302, '/login');
		}

		const isValid = authenticator.check(totp, user.twoFactorSecret);
		if (!isValid) {
			return fail(401, { error: 'Code TOTP invalide. Réessayez.' });
		}

		cookies.delete('plinkk-totp', { path: '/' });

		await prisma.user.update({
			where: { id: user.id },
			data: { lastLogin: new Date() }
		});

		await createUserSession(user.id, event);
		await logUserAction(user.id, 'LOGIN_2FA', undefined, { method: 'TOTP' }, getClientAddress());

		throw redirect(302, returnTo || '/');
	}
};

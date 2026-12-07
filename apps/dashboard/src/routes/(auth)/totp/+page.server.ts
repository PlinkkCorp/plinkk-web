import { fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { authenticator } from 'otplib';
import { prisma } from '@plinkk/prisma';
import {
	checkTotpRateLimit,
	clearTotpFailures,
	createUserSession,
	recordTotpFailure,
	sanitizeReturnTo,
	verifyTotpToken
} from '$lib/server/auth';
import { logUserAction } from '../../../lib/userLogger';

export const load: PageServerLoad = async ({ cookies, locals, url }) => {
	if (locals.user) {
		throw redirect(302, '/');
	}

	const totpUserId = verifyTotpToken(cookies.get('plinkk-totp'));
	if (!totpUserId) {
		cookies.delete('plinkk-totp', { path: '/' });
		throw redirect(302, '/login');
	}

	return {
		returnTo: sanitizeReturnTo(url.searchParams.get('returnTo'))
	};
};

export const actions: Actions = {
	default: async (event) => {
		const { cookies, request, getClientAddress } = event;
		const totpUserId = verifyTotpToken(cookies.get('plinkk-totp'));

		if (!totpUserId) {
			cookies.delete('plinkk-totp', { path: '/' });
			throw redirect(302, '/login');
		}

		const rateKey = `${totpUserId}:${getClientAddress()}`;
		const rateCheck = checkTotpRateLimit(rateKey);
		if (!rateCheck.allowed) {
			return fail(429, {
				error: `Trop de tentatives TOTP. Réessayez dans ${rateCheck.retryAfterSeconds ?? 300}s.`
			});
		}

		const data = await request.formData();
		const totp = String(data.get('totp') || '').replace(/\D/g, '').slice(0, 6);
		const returnTo = sanitizeReturnTo(String(data.get('returnTo') || ''));

		if (totp.length !== 6) {
			return fail(400, { error: 'Veuillez saisir un code à 6 chiffres.' });
		}

		const user = await prisma.user.findUnique({
			where: { id: totpUserId },
			select: { id: true, twoFactorSecret: true }
		});
		if (!user || !user.twoFactorSecret) {
			cookies.delete('plinkk-totp', { path: '/' });
			throw redirect(302, '/login');
		}

		const isValid = authenticator.check(totp, user.twoFactorSecret);
		if (!isValid) {
			const failure = recordTotpFailure(rateKey);
			if (failure.blocked) {
				return fail(429, {
					error: 'Trop de tentatives TOTP échouées. Compte bloqué 5 minutes.'
				});
			}
			return fail(401, {
				error: `Code TOTP invalide (${failure.attemptsLeft} tentative${failure.attemptsLeft > 1 ? 's' : ''} restante${failure.attemptsLeft > 1 ? 's' : ''}).`
			});
		}

		clearTotpFailures(rateKey);
		cookies.delete('plinkk-totp', { path: '/' });

		await prisma.user.update({
			where: { id: user.id },
			data: { lastLogin: new Date() }
		});

		await createUserSession(user.id, event);
		await logUserAction(user.id, 'LOGIN_2FA', undefined, { method: 'TOTP' }, getClientAddress());

		throw redirect(302, returnTo);
	}
};

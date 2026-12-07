import { fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { prisma } from '@plinkk/prisma';
import { createTotpToken, createUserSession, sanitizeReturnTo } from '$lib/server/auth';
import { sendOtp } from '../../../services/otpService';
import { logUserAction } from '../../../lib/userLogger';
import bcrypt from 'bcryptjs';
import z from 'zod';

async function checkUserBan(email: string): Promise<string | null> {
	try {
		const ban = await prisma.bannedEmail.findFirst({
			where: { email, revoquedAt: null }
		});
		if (ban) {
			const isActive =
				ban.time == null ||
				ban.time < 0 ||
				new Date(ban.createdAt).getTime() + ban.time * 60000 > Date.now();
			if (isActive) {
				return `Votre compte a été banni pour la raison suivante: ${
					ban.reason || 'Violation des règles'
				}. Veuillez contacter l'administration pour plus de détails à contact@plinkk.fr`;
			}
		}
	} catch {
		// ignore ban check errors
	}
	return null;
}

export const load: PageServerLoad = async ({ locals, url }) => {
	if (locals.user) {
		throw redirect(302, '/');
	}

	return {
		returnTo: sanitizeReturnTo(url.searchParams.get('returnTo')),
		email: url.searchParams.get('email') || '',
		step: url.searchParams.get('step') || 'choice',
		error: url.searchParams.get('error') || null,
		message: url.searchParams.get('message') || null,
		googleClientId: process.env.GOOGLE_OAUTH2_ID || process.env.ID_CLIENT || ''
	};
};

export const actions: Actions = {
	email: async ({ request }) => {
		const data = await request.formData();
		const email = String(data.get('email') || '').trim().toLowerCase();
		const returnTo = sanitizeReturnTo(String(data.get('returnTo') || ''));

		try {
			z.string().email().parse(email);
		} catch {
			return fail(400, { error: 'Email invalide', email, step: 'choice' });
		}

		const user = await prisma.user.findFirst({
			where: { email },
			select: { id: true, email: true, hasPassword: true }
		});

		if (!user) {
			return fail(404, { error: 'Utilisateur introuvable', email, step: 'choice' });
		}

		const banReason = await checkUserBan(user.email);
		if (banReason) {
			return fail(403, { error: banReason, email, step: 'choice' });
		}

		if (!user.hasPassword) {
			const otpResult = await sendOtp(email);
			if (!otpResult.ok) {
				const msgs: Record<string, string> = {
					cooldown: `Attends encore ${otpResult.cooldownSeconds || 0}s avant de renvoyer un email.`,
					max_sends: "Tu as atteint la limite d'envois. Réessaie dans 15 minutes.",
					quota_exceeded: 'Le service de connexion OTP est temporairement indisponible.',
					registration_disabled: 'La connexion OTP est temporairement indisponible.',
					send_failed: "Impossible d'envoyer le code OTP pour le moment."
				};
				return fail(400, {
					error: msgs[otpResult.error || 'send_failed'] || "Erreur lors de l'envoi de l'OTP",
					email,
					step: 'choice'
				});
			}
			throw redirect(302, `/join/verify?email=${encodeURIComponent(email)}`);
		}

		const params = new URLSearchParams({ step: 'password', email });
		if (returnTo) params.set('returnTo', returnTo);
		throw redirect(302, `/login?${params.toString()}`);
	},

	login: async (event) => {
		const { request, getClientAddress, cookies } = event;
		const data = await request.formData();
		const email = String(data.get('email') || '').trim().toLowerCase();
		const password = String(data.get('password') || '');
		const returnTo = sanitizeReturnTo(String(data.get('returnTo') || ''));

		try {
			z.string().email().parse(email);
		} catch {
			return fail(400, { error: 'Email invalide', email, step: 'password' });
		}

		const user = await prisma.user.findFirst({
			where: { email },
			select: { id: true, email: true, password: true, hasPassword: true, twoFactorEnabled: true }
		});

		if (!user) {
			return fail(401, { error: 'Identifiants incorrects', email, step: 'password' });
		}

		if (!user.hasPassword) {
			return fail(400, {
				error: 'Ce compte utilise la connexion par email (OTP).',
				email,
				step: 'password'
			});
		}

		const valid = await bcrypt.compare(password, user.password);
		if (!valid) {
			return fail(401, { error: 'Mot de passe incorrect', email, step: 'password' });
		}

		const banReason = await checkUserBan(user.email);
		if (banReason) {
			return fail(403, { error: banReason, email, step: 'password' });
		}

		if (user.twoFactorEnabled) {
			cookies.set('plinkk-totp', createTotpToken(user.id), {
				path: '/',
				httpOnly: true,
				sameSite: 'lax',
				secure: process.env.NODE_ENV === 'production',
				maxAge: 300
			});
			throw redirect(
				302,
				`/totp${returnTo !== '/' ? `?returnTo=${encodeURIComponent(returnTo)}` : ''}`
			);
		}

		await prisma.user.update({
			where: { id: user.id },
			data: { lastLogin: new Date() }
		});

		await createUserSession(user.id, event);
		await logUserAction(user.id, 'LOGIN', undefined, { method: 'PASSWORD' }, getClientAddress());

		throw redirect(302, returnTo);
	}
};

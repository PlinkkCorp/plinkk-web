import { fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad, RequestEvent } from './$types';
import { prisma } from '@plinkk/prisma';
import z from 'zod';
import { createUserSession } from '$lib/server/auth';
import { sendOtp, verifyOtpCode } from '../../../../services/otpService';
import { logUserAction } from '../../../../lib/userLogger';
import { generateNanoId } from '../../../../utils/generateId';
import { ensureOnboardingCompletedForLegacyAccount } from '../../../../lib/onboarding';

async function createOrLoginUser(email: string, event: RequestEvent) {
	const existing = await prisma.user.findFirst({
		where: { email },
		select: { id: true, onboardingCompleted: true, emailVerified: true, createdAt: true }
	});
	if (existing) {
		if (!existing.emailVerified) {
			await prisma.user.update({
				where: { id: existing.id },
				data: { emailVerified: true }
			});
		}
		return {
			id: existing.id,
			onboardingCompleted: existing.onboardingCompleted,
			createdAt: existing.createdAt
		};
	}

	const base = email.split('@')[0].replace(/[^a-z0-9]/gi, '').slice(0, 20) || 'user';
	const uid = `${base}-${generateNanoId(6)}`;

	const user = await prisma.user.create({
		data: {
			id: uid,
			userName: uid,
			name: uid,
			email,
			password: '',
			hasPassword: false,
			emailVerified: true,
			onboardingCompleted: false,
			role: {
				connectOrCreate: {
					where: { name: 'USER' },
					create: { id: 'USER', name: 'USER' }
				}
			},
			cosmetics: { create: {} }
		},
		select: { id: true, onboardingCompleted: true, createdAt: true }
	});

	try {
		const trackingId = event.cookies.get('plinkk_tid') || user.id;
		await prisma.funnelEvent.create({
			data: {
				event: 'join_email_verified',
				sessionId: trackingId,
				userId: user.id,
				ip: event.getClientAddress(),
				userAgent: event.request.headers.get('user-agent') || null,
				referrer: event.request.headers.get('referer') || null
			}
		});
	} catch {
		// ignore tracking failure
	}

	return user;
}

export const load: PageServerLoad = async ({ locals, url }) => {
	const me = locals.user;
	if (me && (!me.hasPassword || me.emailVerified)) {
		throw redirect(302, '/');
	}

	const email = (
		me?.hasPassword && !me.emailVerified ? me.email : url.searchParams.get('email') || ''
	).trim();

	if (!email) {
		throw redirect(302, '/join');
	}

	return {
		email,
		error: url.searchParams.get('error') ?? null
	};
};

export const actions: Actions = {
	verify: async (event) => {
		const data = await event.request.formData();
		const email = String(data.get('email') || '').trim().toLowerCase();
		const rawCode = String(data.get('code') || data.get('otp') || '')
			.replace(/\D/g, '')
			.trim();

		if (!email || !rawCode) {
			return fail(400, { error: 'Code manquant', email });
		}

		if (rawCode.length !== 6) {
			return fail(400, { error: 'Code invalide (6 chiffres requis)', email });
		}

		let result;
		try {
			result = await verifyOtpCode(email, rawCode);
		} catch {
			return fail(500, { error: 'Erreur de vérification. Réessaie.', email });
		}

		if (!result.ok) {
			const msgs: Record<string, string> = {
				invalid_code:
					result.attemptsLeft === 0
						? 'Trop de tentatives. Compte bloqué 10 minutes.'
						: `Code incorrect. Il te reste ${result.attemptsLeft} tentative${(result.attemptsLeft ?? 0) > 1 ? 's' : ''}.`,
				expired: 'Ce code a expiré. Demande un nouveau code.',
				used: 'Ce code a déjà été utilisé.',
				blocked: `Compte temporairement bloqué jusqu'à ${result.blockedUntil?.toLocaleTimeString('fr-FR') ?? ''}.`,
				not_found: 'Code introuvable. Demande un nouveau code.'
			};
			return fail(400, { error: msgs[result.error ?? ''] ?? 'Erreur inattendue', email });
		}

		let user;
		try {
			const ban = await prisma.bannedEmail.findFirst({
				where: { email, revoquedAt: null }
			});
			if (
				ban &&
				(ban.time == null ||
					ban.time < 0 ||
					new Date(ban.createdAt).getTime() + ban.time * 60000 > Date.now())
			) {
				return fail(403, {
					error: `Ce compte a été banni${ban.reason ? ` : ${ban.reason}` : ''}.`,
					email
				});
			}

			user = await createOrLoginUser(email, event);
			await createUserSession(user.id, event);
			await logUserAction(user.id, 'JOIN_OTP', undefined, { email }, event.getClientAddress());
		} catch {
			return fail(500, { error: 'Connexion impossible pour le moment. Réessaie.', email });
		}

		const onboardingCompleted = await ensureOnboardingCompletedForLegacyAccount(user);
		throw redirect(302, onboardingCompleted ? '/' : '/onboarding');
	},

	resend: async ({ request }) => {
		const data = await request.formData();
		const email = String(data.get('email') || '').trim().toLowerCase();
		try {
			z.string().email().parse(email);
		} catch {
			return fail(400, { error: 'Adresse email invalide', email });
		}

		const result = await sendOtp(email);
		if (!result.ok) {
			const msgs: Record<string, string> = {
				cooldown: `Attends encore ${result.cooldownSeconds ?? 0}s avant de renvoyer un email.`,
				max_sends: "Tu as atteint la limite d'envois. Réessaie dans 15 minutes.",
				quota_exceeded: 'Le service est temporairement indisponible.',
				send_failed: "Impossible d'envoyer le code OTP pour le moment."
			};
			return fail(400, { error: msgs[result.error ?? 'send_failed'] ?? 'Erreur lors du renvoi', email });
		}

		return { resent: true, email };
	}
};

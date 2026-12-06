import { fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import z from 'zod';
import { sendOtp } from '../../../services/otpService';

export const load: PageServerLoad = async ({ locals, url }) => {
	const me = locals.user;
	if (me && (!me.hasPassword || me.emailVerified)) {
		throw redirect(302, '/');
	}

	const queryEmail = url.searchParams.get('email') ?? '';
	const formEmail = me?.hasPassword && !me.emailVerified ? me.email : queryEmail;

	return {
		error: url.searchParams.get('error') ?? null,
		email: formEmail,
		googleClientId: process.env.GOOGLE_OAUTH2_ID || process.env.ID_CLIENT || ''
	};
};

export const actions: Actions = {
	default: async ({ locals, request }) => {
		const me = locals.user;
		if (me && (!me.hasPassword || me.emailVerified)) {
			throw redirect(302, '/');
		}

		const data = await request.formData();
		const rawEmail = (
			me?.hasPassword && !me.emailVerified ? me.email : String(data.get('email') || '')
		)
			.trim()
			.toLowerCase();

		try {
			z.string().email().parse(rawEmail);
		} catch {
			return fail(400, { error: 'Adresse email invalide', email: rawEmail });
		}

		let result;
		try {
			result = await sendOtp(rawEmail);
		} catch {
			return fail(500, {
				error: "Impossible d'envoyer le code pour le moment. Réessaie dans quelques instants.",
				email: rawEmail
			});
		}

		if (!result.ok) {
			const msgs: Record<string, string> = {
				cooldown: `Attends encore ${result.cooldownSeconds ?? 0}s avant de renvoyer un email.`,
				max_sends: "Tu as atteint la limite d'envois. Réessaie dans 15 minutes.",
				quota_exceeded: "Le service d'inscription est temporairement indisponible. Réessaie plus tard.",
				registration_disabled: 'Les inscriptions par email sont actuellement désactivées.',
				send_failed: "Impossible d'envoyer le code OTP pour le moment. Réessaie dans quelques instants."
			};
			return fail(400, {
				error: msgs[result.error ?? 'send_failed'] ?? 'Erreur inattendue',
				email: rawEmail
			});
		}

		throw redirect(302, `/join/verify?email=${encodeURIComponent(rawEmail)}`);
	}
};

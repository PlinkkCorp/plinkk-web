import { fail } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import z from 'zod';
import { prisma } from '@plinkk/prisma';
import { generateToken } from '../../../../lib/token';
import { logUserAction } from '../../../../lib/userLogger';
import { EmailService } from '../../../../services/emailService';

export const load: PageServerLoad = async ({ url }) => {
	return {
		error: url.searchParams.get('error') ?? null,
		success: url.searchParams.get('success') === '1',
		email: url.searchParams.get('email') ?? ''
	};
};

export const actions: Actions = {
	default: async ({ request, getClientAddress }) => {
		const data = await request.formData();
		const email = String(data.get('email') || '').trim().toLowerCase();

		if (!email) {
			return fail(400, { error: "L'e-mail est requis.", email });
		}

		try {
			z.string().email().parse(email);
		} catch {
			return fail(400, { error: 'E-mail invalide.', email });
		}

		const user = await prisma.user.findUnique({
			where: { email },
			select: { id: true, userName: true }
		});

		if (user) {
			const token = generateToken(32);
			const expiresAt = new Date(Date.now() + 60 * 60 * 1000);

			await prisma.magicLink.create({
				data: {
					token,
					userId: user.id,
					expiresAt
				}
			});

			EmailService.sendPasswordResetEmail(email, user.userName, token).catch((err) => {
				console.error('[EMAIL ERROR] Failed to send password reset email:', err);
			});

			await logUserAction(
				user.id,
				'PASSWORD_RESET_REQUESTED',
				undefined,
				{ email },
				getClientAddress()
			);
		}

		return { success: true };
	}
};

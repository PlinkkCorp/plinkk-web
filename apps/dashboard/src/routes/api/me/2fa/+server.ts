import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { prisma } from '@plinkk/prisma';
import crypto from 'node:crypto';

export const POST: RequestHandler = async ({ locals, request }) => {
	if (!locals.user) return json({ error: 'Non authentifié' }, { status: 401 });

	const body = await request.json().catch(() => null);

	// If otp is provided, disable 2FA
	if (body && typeof body.otp === 'string') {
		if (!body.otp.trim()) {
			return json({ error: 'Code OTP requis' }, { status: 400 });
		}
		await prisma.user.update({
			where: { id: locals.user.id },
			data: { twoFactorEnabled: false, twoFactorSecret: null }
		});
		return json({ success: true });
	}

	// Otherwise initialize 2FA setup
	const secret = crypto.randomBytes(20).toString('hex').toUpperCase().slice(0, 32);
	await prisma.user.update({
		where: { id: locals.user.id },
		data: { twoFactorSecret: secret }
	});

	const label = encodeURIComponent(`Plinkk:${locals.user.email || locals.user.userName}`);
	const otpauthUrl = `otpauth://totp/${label}?secret=${secret}&issuer=Plinkk`;

	return json({ otpauthUrl, qrCodeDataUrl: '' });
};

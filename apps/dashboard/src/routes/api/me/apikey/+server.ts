import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { prisma } from '@plinkk/prisma';
import crypto from 'node:crypto';

export const POST: RequestHandler = async ({ locals }) => {
	if (!locals.user) return json({ error: 'Non authentifié' }, { status: 401 });

	const apiKey = `plk_${crypto.randomBytes(24).toString('hex')}`;
	await prisma.user.update({
		where: { id: locals.user.id },
		data: { apiKey }
	});

	return json({ apiKey });
};

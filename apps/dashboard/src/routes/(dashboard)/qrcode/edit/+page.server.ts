import { error, redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { prisma } from '@plinkk/prisma';

export const load: PageServerLoad = async ({ locals, url }) => {
	if (!locals.user) {
		throw redirect(302, '/login?returnTo=/qrcodes');
	}

	const plinkkId = url.searchParams.get('plinkkId') || '';
	const qrId = url.searchParams.get('qrId') || '';

	if (!plinkkId) {
		throw redirect(302, '/qrcodes');
	}

	const plinkk = await prisma.plinkk.findFirst({
		where: { id: plinkkId, userId: locals.user.id },
		select: { id: true, name: true, slug: true }
	});

	if (!plinkk) {
		throw error(404, 'Plinkk introuvable');
	}

	if (qrId) {
		const qrCode = await prisma.qrCode.findFirst({
			where: { id: qrId, plinkkId, userId: locals.user.id },
			select: { id: true }
		});
		if (!qrCode) {
			throw error(404, 'QR Code introuvable');
		}
	}

	return {
		plinkk,
		initialQrId: qrId || null
	};
};

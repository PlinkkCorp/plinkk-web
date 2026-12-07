import { redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { prisma } from '@plinkk/prisma';
import { getMaxQrCodes } from '@plinkk/shared';

export const load: PageServerLoad = async ({ locals }) => {
	if (!locals.user) {
		throw redirect(302, '/login?returnTo=/qrcodes');
	}

	const [plinkks, qrCodes] = await Promise.all([
		prisma.plinkk.findMany({
			where: { userId: locals.user.id },
			select: { id: true, name: true, slug: true },
			orderBy: [{ isDefault: 'desc' }, { index: 'asc' }]
		}),
		prisma.qrCode.findMany({
			where: { userId: locals.user.id },
			include: {
				plinkk: { select: { id: true, name: true, slug: true } }
			},
			orderBy: { createdAt: 'desc' }
		})
	]);

	const totalQrCodes = qrCodes.length;
	const totalScans = qrCodes.reduce((sum, qr) => sum + (qr.scansCount || 0), 0);
	const maxQrCodes = getMaxQrCodes(locals.user);

	return {
		plinkks,
		qrCodes: qrCodes.map((qr) => ({
			...qr,
			createdAt: qr.createdAt.toISOString(),
			updatedAt: qr.updatedAt.toISOString()
		})),
		totalQrCodes,
		totalScans,
		maxQrCodes,
		publicUrl: process.env.PUBLIC_URL || process.env.FRONTEND_URL || 'https://plinkk.fr'
	};
};

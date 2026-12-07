import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { prisma } from '@plinkk/prisma';
import { requireAdminApi } from '$lib/server/adminApi';
import { logDetailedAdminAction } from '$lib/adminLogger';

export const POST: RequestHandler = async ({ locals, params, request, getClientAddress }) => {
	const auth = await requireAdminApi(locals, 'MANAGE_USERS');
	if (!auth.ok) return auth.response;

	const { id } = params;
	try {
		const body = (await request.json().catch(() => ({}))) as {
			isVerified?: boolean;
			isPartner?: boolean;
			isPremium?: boolean;
		};

		const currentUser = await prisma.user.findUnique({
			where: { id },
			select: {
				isVerified: true,
				isPartner: true,
				isPremium: true,
				premiumSource: true
			}
		});
		if (!currentUser) return json({ error: 'Utilisateur introuvable' }, { status: 404 });

		const data: {
			isVerified?: boolean;
			isPartner?: boolean;
			isPremium?: boolean;
			premiumSource?: string | null;
			premiumUntil?: Date | null;
		} = {};
		if (typeof body.isVerified === 'boolean') data.isVerified = body.isVerified;
		if (typeof body.isPartner === 'boolean') data.isPartner = body.isPartner;

		if (typeof body.isPremium === 'boolean' && body.isPremium !== currentUser.isPremium) {
			if (currentUser.premiumSource === 'STRIPE') {
				return json(
					{ error: 'Abonnement Stripe actif : impossible de modifier manuellement le statut Premium' },
					{ status: 403 }
				);
			}
			data.isPremium = body.isPremium;
			data.premiumSource = body.isPremium ? 'ADMIN' : null;
			if (!body.isPremium) data.premiumUntil = null;
		}

		await prisma.user.update({ where: { id }, data });
		await logDetailedAdminAction(
			auth.user.id,
			'UPDATE_BADGES',
			id,
			currentUser,
			{
				isVerified: data.isVerified,
				isPartner: data.isPartner,
				isPremium: data.isPremium,
				premiumSource: data.premiumSource
			},
			getClientAddress()
		).catch(() => {});

		return json({ success: true });
	} catch (err) {
		console.error('Error in POST /admin/users/[id]/badges:', err);
		return json({ error: 'Impossible de mettre à jour les badges' }, { status: 500 });
	}
};

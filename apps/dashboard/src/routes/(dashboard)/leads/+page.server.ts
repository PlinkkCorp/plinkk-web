import { redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { prisma } from '@plinkk/prisma';

interface LeadMeta {
	linkId?: string;
	formData?: Record<string, unknown>;
}

export const load: PageServerLoad = async ({ locals }) => {
	if (!locals.user) {
		throw redirect(302, '/login?returnTo=/leads');
	}

	const userPlinkks = await prisma.plinkk.findMany({
		where: { userId: locals.user.id },
		select: { id: true, name: true, slug: true }
	});
	const plinkkIds = userPlinkks.map((p) => p.id);

	const leads = await prisma.pageStat.findMany({
		where: {
			eventType: 'LEAD',
			plinkkId: { in: plinkkIds }
		},
		include: {
			plinkk: { select: { id: true, name: true, slug: true } }
		},
		orderBy: { createdAt: 'desc' },
		take: 500
	});

	const linkIds = leads
		.map((l) => {
			const meta = l.meta as unknown as LeadMeta | null;
			return meta?.linkId;
		})
		.filter(Boolean) as string[];

	const links = linkIds.length
		? await prisma.link.findMany({
				where: { id: { in: linkIds } },
				select: { id: true, text: true }
			})
		: [];

	const linkMap = new Map(links.map((l) => [l.id, l]));

	const enrichedLeads = leads.map((lead) => {
		const meta = lead.meta as unknown as LeadMeta | null;
		const link = meta?.linkId ? linkMap.get(meta.linkId) ?? null : null;
		const formData = meta?.formData || {};

		let leadName = '';
		let leadEmail = '';
		let leadMessage = '';

		Object.entries(formData).forEach(([key, val]) => {
			const k = key.toLowerCase();
			if (!leadName && (k.includes('nom') || k.includes('name') || k.includes('prenom') || k.includes('prénom'))) {
				leadName = String(val);
			} else if (!leadEmail && (k.includes('email') || k.includes('mail') || k.includes('courriel'))) {
				leadEmail = String(val);
			} else if (
				!leadMessage &&
				(k.includes('message') || k.includes('sujet') || k.includes('objet') || k.includes('contenu'))
			) {
				leadMessage = String(val);
			}
		});

		return {
			id: lead.id,
			createdAt: lead.createdAt.toISOString(),
			linkInfo: link,
			leadName,
			leadEmail,
			leadMessage
		};
	});

	return {
		leads: enrichedLeads
	};
};

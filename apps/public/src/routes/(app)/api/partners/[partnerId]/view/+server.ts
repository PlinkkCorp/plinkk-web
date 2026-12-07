import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types.js';
import { prisma } from '@plinkk/prisma';
import { shouldTrackByIp } from '$lib/server/ipRateLimit';

export const POST: RequestHandler = async ({ params, getClientAddress }) => {
    const { partnerId } = params;
    if (!partnerId || partnerId.length > 64 || !/^[a-zA-Z0-9_-]+$/.test(partnerId)) {
        return json({ error: 'invalid_partner_id' }, { status: 400 });
    }

    if (!shouldTrackByIp(getClientAddress(), 'partner_view', partnerId)) {
        return json({ ok: true, tracked: false });
    }

    const today = new Date(new Date().setUTCHours(0, 0, 0, 0));

    try {
        await prisma.partnerStatDaily.upsert({
            where: {
                partnerId_date: {
                    partnerId,
                    date: today
                }
            },
            update: { views: { increment: 1 } },
            create: {
                partnerId,
                date: today,
                views: 1,
                clicks: 0
            }
        });
    } catch {
        // ignore invalid/inactive partnerId
    }

    return json({ ok: true });
};

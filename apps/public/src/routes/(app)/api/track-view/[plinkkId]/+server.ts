import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types.js';
import { prisma } from '@plinkk/prisma';
import { recordPlinkkView } from '@plinkk/shared';
import { shouldRecordProfileView } from '$lib/server/ipRateLimit';

export const POST: RequestHandler = async ({ params, getClientAddress }) => {
    const { plinkkId } = params;
    const clientIp = getClientAddress();

    if (!plinkkId || plinkkId.length > 64 || !/^[a-zA-Z0-9_-]+$/.test(plinkkId)) {
        return json({ error: 'invalid_plinkk_id' }, { status: 400 });
    }

    const plinkk = await prisma.plinkk.findUnique({
        where: { id: plinkkId },
        select: { id: true, userId: true, isActive: true },
    });

    if (!plinkk || !plinkk.isActive) {
        return json({ error: 'plinkk_not_found' }, { status: 404 });
    }

    if (!shouldRecordProfileView(clientIp, plinkkId)) {
        return json({ ok: true, tracked: false, reason: 'ip_cooldown' });
    }

    await recordPlinkkView(prisma, plinkkId, plinkk.userId, {
        ip: clientIp,
    } as Parameters<typeof recordPlinkkView>[3]);

    return json({ ok: true, tracked: true });
};

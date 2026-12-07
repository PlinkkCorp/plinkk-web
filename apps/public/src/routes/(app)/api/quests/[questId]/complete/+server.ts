import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types.js';
import { prisma } from '@plinkk/prisma';

export const POST: RequestHandler = async ({ params, locals }) => {
    const { questId } = params;
    if (!questId || questId.length > 64 || !/^[a-zA-Z0-9_-]+$/.test(questId)) {
        return json({ error: 'invalid_quest_id', message: 'Identifiant de quête invalide' }, { status: 400 });
    }

    const user = locals.user;
    if (!user) {
        return json({ error: 'unauthorized', message: 'Connectez-vous pour gagner des gems' }, { status: 401 });
    }

    const userId = user.id;

    const quest = await prisma.partnerQuest.findUnique({
        where: { id: questId },
        select: {
            id: true,
            partnerId: true,
            isActive: true,
            rewardGems: true,
            actionUrl: true,
            partner: { select: { isActive: true } }
        }
    });

    if (!quest || !quest.isActive || !quest.partner.isActive) {
        return json({ error: 'not_found', message: 'Quête introuvable ou inactive' }, { status: 404 });
    }

    const existing = await prisma.userQuest.findUnique({
        where: {
            userId_partnerQuestId: { userId, partnerQuestId: questId }
        },
        select: { id: true }
    });

    if (existing) {
        return json({ ok: true, alreadyCompleted: true, actionUrl: quest.actionUrl });
    }

    const today = new Date(new Date().setUTCHours(0, 0, 0, 0));

    try {
        await prisma.$transaction([
            prisma.userQuest.create({
                data: { userId, partnerQuestId: questId, gemsRewarded: quest.rewardGems }
            }),
            prisma.user.update({
                where: { id: userId },
                data: { plinkkGems: { increment: quest.rewardGems } }
            }),
            prisma.partnerStatDaily.upsert({
                where: {
                    partnerId_date: {
                        partnerId: quest.partnerId,
                        date: today
                    }
                },
                update: { clicks: { increment: 1 } },
                create: {
                    partnerId: quest.partnerId,
                    date: today,
                    clicks: 1,
                    views: 0
                }
            })
        ]);
    } catch (err: unknown) {
        if (err && typeof err === 'object' && 'code' in err && err.code === 'P2002') {
            return json({ ok: true, alreadyCompleted: true, actionUrl: quest.actionUrl });
        }
        throw err;
    }

    return json({ ok: true, rewardGems: quest.rewardGems, actionUrl: quest.actionUrl });
};

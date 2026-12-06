import type { FastifyInstance } from "fastify";
import { prisma } from "@plinkk/prisma";
import { requireAuthRedirect } from "../../middleware/auth";
import { affiliateService, verifyRoleIsStaff } from "@plinkk/shared";

export async function dashboardPartnershipRoutes(fastify: FastifyInstance) {
    fastify.addHook("preHandler", requireAuthRedirect);

    // GET /partnership is served by SvelteKit

    fastify.post("/links", async (request, reply) => {
        const userId = request.userId!;
        const body = request.body as { slug?: string; type?: "RANDOM" | "CUSTOM" };

        // Prevent non-staff (partners included) from creating or modifying affiliate links here.
        // Affiliate links should be managed by staff via the admin routes.
        const userInfo = request.currentUser!;
        if (!verifyRoleIsStaff(userInfo.role)) {
            return reply.code(403).send({ error: "forbidden" });
        }

        try {
            const link = await affiliateService.createLink(userId, body);
            return reply.send({ success: true, link });
        } catch (e) {
            return reply.code(400).send({ error: "failed_to_create_link" });
        }
    });

    fastify.get("/quest/:questId/start", async (request, reply) => {
        const userId = request.userId!;
        const { questId } = request.params as { questId: string };

        const quest = await prisma.partnerQuest.findUnique({
            where: { id: questId },
            include: { partner: true }
        });

        if (!quest || !quest.isActive || !quest.partner.isActive) {
            return reply.redirect("/partners");
        }

        // Check if already completed
        const existing = await prisma.userQuest.findUnique({
            where: {
                userId_partnerQuestId: {
                    userId,
                    partnerQuestId: questId
                }
            }
        });

        if (!existing) {
            // Reward gems and record completion
            await prisma.$transaction([
                prisma.userQuest.create({
                    data: {
                        userId,
                        partnerQuestId: questId,
                        gemsRewarded: quest.rewardGems
                    }
                }),
                prisma.user.update({
                    where: { id: userId },
                    data: { plinkkGems: { increment: quest.rewardGems } }
                }),
                prisma.partnerStatDaily.upsert({
                    where: {
                        partnerId_date: {
                            partnerId: quest.partnerId,
                            date: new Date(new Date().setUTCHours(0, 0, 0, 0))
                        }
                    },
                    update: { clicks: { increment: 1 } },
                    create: {
                        partnerId: quest.partnerId,
                        date: new Date(new Date().setUTCHours(0, 0, 0, 0)),
                        clicks: 1,
                        views: 0
                    }
                })
            ]);
        }

        return reply.redirect(quest.actionUrl);
    });
}

import type { FastifyInstance } from "fastify";
import { prisma } from "@plinkk/prisma";
import { requireAuth } from "../../middleware/auth";

export function dashboardLeadsRoutes(fastify: FastifyInstance) {
  // GET /leads is served by SvelteKit

  // API: delete a lead
  fastify.delete("/api/:id", { preHandler: [requireAuth] }, async function (request, reply) {
    const userId = request.userId!;
    const { id } = request.params as { id: string };

    const userPlinkks = await prisma.plinkk.findMany({
      where: { userId },
      select: { id: true },
    });
    const plinkkIds = userPlinkks.map((p) => p.id);

    const lead = await prisma.pageStat.findFirst({
      where: { id, eventType: "LEAD", plinkkId: { in: plinkkIds } },
    });

    if (!lead) {
      return reply.code(404).send({ error: "not_found" });
    }

    await prisma.pageStat.delete({ where: { id } });
    return reply.send({ ok: true });
  });
}

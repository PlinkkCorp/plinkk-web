import type { FastifyInstance } from 'fastify';
import { prisma } from "@plinkk/prisma";
import { logUserAction } from "../../../lib/userLogger";

// const prisma = new PrismaClient();

export default async function dashboardUserSessionsRoutes(fastify: FastifyInstance) {
    fastify.delete('/:id', async (req, reply) => {
        const userId = req.session.get("data");
        if (!userId) return reply.code(401).send({ error: 'Unauthorized' });

        const { id } = req.params as { id: string };

        const session = await prisma.session.findUnique({ where: { id } });
        if (!session || session.userId !== String(userId)) {
            return reply.code(404).send({ error: 'Session not found' });
        }

        await prisma.session.delete({ where: { id } });
        await logUserAction(String(userId), "REVOKE_SESSION", id, { ip: session.ip, userAgent: session.userAgent }, req.ip);
        return { success: true };
    });
}

import type { FastifyInstance } from "fastify";
import { prisma } from "@plinkk/prisma";
import { requireAuthRedirect } from "../../middleware/auth";
import { logUserAction } from "../../lib/userLogger";

export function dashboardAccountRoutes(fastify: FastifyInstance) {
  fastify.post("/connections/unlink", { preHandler: [requireAuthRedirect] }, async function (request, reply) {
    const { provider } = request.body as { provider: string };
    const userId = request.userId!;

    const connection = await prisma.connection.findFirst({
      where: { userId, provider },
    });

    if (!connection) {
      return reply.code(400).send({ success: false, error: "Connexion introuvable" });
    }

    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) return reply.code(404).send({ success: false, error: "Utilisateur introuvable" });

    // If this is an identity connection (allows login), ensure user has another way to login.
    if (connection.isIdentity) {
         const identityConnectionsCount = await prisma.connection.count({
            where: { userId, isIdentity: true }
         });
         
         // If this is the last identity provider...
         if (identityConnectionsCount <= 1) {
             // ...and the user has no password
             if (!user.hasPassword) {
                 return reply.code(400).send({ 
                     success: false, 
                     error: "LAST_IDENTITY_NO_PASSWORD",
                     message: "Vous ne pouvez pas supprimer la dernière méthode de connexion sans définir un mot de passe." 
                 });
             }
         }
    }

    await prisma.connection.delete({
      where: { id: connection.id },
    });

    await logUserAction(userId, "UNLINK_ACCOUNT", connection.id, { provider }, request.ip);

    return reply.send({ success: true });
  });

  fastify.post("/verify-email", { preHandler: [requireAuthRedirect] }, async function (request, reply) {
    const userId = request.userId!;
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, email: true, userName: true, emailVerified: true }
    });

    if (!user) return reply.code(404).send({ success: false, error: "USER_NOT_FOUND" });
    if (user.emailVerified) return reply.code(400).send({ success: false, error: "EMAIL_ALREADY_VERIFIED" });

    // Generate or get existing magic link/token for verification
    // Since EmailService.sendEmailVerification expects a token, we should generate one
    const { EmailService } = await import("../../services/emailService.js");
    const token = Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
    
    // Store token in MagicLink table (assuming it's used for this based on schema)
    await prisma.magicLink.create({
      data: {
        token,
        userId: user.id,
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000) // 24 hours
      }
    });

    const sent = await EmailService.sendEmailVerification(user.email, user.userName, token);

    if (!sent) {
      return reply.code(500).send({ success: false, error: "EMAIL_SEND_FAILED" });
    }

    return reply.send({ success: true });
  });
}

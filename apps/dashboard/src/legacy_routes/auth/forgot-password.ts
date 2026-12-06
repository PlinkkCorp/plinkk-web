/**
 * Route pour réinitialiser son mot de passe
 * - forgotPasswordRoutes
 * 
 * GET  /auth/forgot-password     → page formulaire email
 * POST /auth/forgot-password     → envoie un email avec un lien de réinitialisation
 * GET  /auth/reset-password      → page de réinitialisation du mot de passe
 * POST /auth/reset-password      → réinitialisation du mot de passe
 */
import type { FastifyInstance } from "fastify";
import z from "zod";
import { prisma } from "@plinkk/prisma";
import { generateToken } from "../../lib/token";
import { logUserAction } from "../../lib/userLogger";
import { EmailService } from "../../services/emailService";

/**
 * Enregistre les routes pour la réinitialisation du mot de passe
 * @param fastify - L'instance fastify
 */
export function forgotPasswordRoutes(fastify: FastifyInstance) {
    // POST: Process forgot password request
    fastify.post("/auth/forgot-password", async (request, reply) => {
        const { email } = request.body as { email?: string };

        if (!email) {
            return reply.redirect(`/auth/forgot-password?error=${encodeURIComponent("L'e-mail est requis.")}`);
        }

        try {
            z.string().email().parse(email);
        } catch {
            return reply.redirect(`/auth/forgot-password?error=${encodeURIComponent("E-mail invalide.")}&email=${encodeURIComponent(email)}`);
        }

        const user = await prisma.user.findUnique({
            where: { email },
            select: { id: true, userName: true },
        });

        if (user) {
            const token = generateToken(32);
            const expiresAt = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

            await prisma.magicLink.create({
                data: {
                    token,
                    userId: user.id,
                    expiresAt,
                },
            });

            const resetLink = `${process.env.FRONTEND_URL || "https://dash.plinkk.fr"}/auth/reset-password?token=${token}`;

            setImmediate(() => {
                EmailService.sendPasswordResetEmail(email, user.userName, token).catch((err) => {
                    console.error("[EMAIL ERROR] Failed to send password reset email:", err);
                });
            });

            await logUserAction(user.id, "PASSWORD_RESET_REQUESTED", undefined, { email }, request.ip);
        }

        // Always show success to prevent email enumeration
        return reply.redirect("/auth/forgot-password?success=1");
    });

    fastify.post("/auth/reset-password", async (request, reply) => {
        const { token, password, confirmPassword } = request.body as {
            token?: string;
            password?: string;
            confirmPassword?: string;
        };

        if (!token || !password || !confirmPassword) {
            return reply.redirect(`/auth/reset-password?token=${encodeURIComponent(token || "")}&error=${encodeURIComponent("Tous les champs sont requis.")}`);
        }

        if (password !== confirmPassword) {
            return reply.redirect(`/auth/reset-password?token=${encodeURIComponent(token)}&error=${encodeURIComponent("Les mots de passe ne correspondent pas.")}`);
        }

        if (password.length < 8) {
            return reply.redirect(`/auth/reset-password?token=${encodeURIComponent(token)}&error=${encodeURIComponent("Le mot de passe doit faire au moins 8 caractères.")}`);
        }

        const magic = await prisma.magicLink.findUnique({ where: { token } });

        if (!magic || magic.expiresAt < new Date()) {
            return reply.redirect("/login?error=Lien expiré ou invalide.");
        }

        const hashedPassword = await Bun.password.hash(password);

        await prisma.$transaction([
            prisma.user.update({
                where: { id: magic.userId },
                data: { password: hashedPassword, updatedAt: new Date() },
            }),
            prisma.magicLink.delete({ where: { token } }),
        ]);

        await logUserAction(magic.userId, "PASSWORD_RESET_SUCCESS", undefined, {}, request.ip);

        return reply.redirect("/login?message=Votre mot de passe a été réinitialisé.");
    });
}

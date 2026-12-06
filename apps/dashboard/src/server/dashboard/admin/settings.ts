import type { FastifyInstance } from "fastify";
import { ensurePermission } from "../../../lib/permissions";
import { logAdminAction } from "../../../lib/adminLogger";
import { requireAuth } from "../../../middleware/auth";
import { prisma } from "@plinkk/prisma";

function getSafeDiscordWebhookOrigin(hostname: string): string {
  switch (hostname.toLowerCase()) {
    case "discord.com":
      return "https://discord.com";
    case "discordapp.com":
      return "https://discordapp.com";
    case "ptb.discord.com":
      return "https://ptb.discord.com";
    case "canary.discord.com":
      return "https://canary.discord.com";
    default:
      throw new Error("Invalid host for Discord webhook URL");
  }
}

const DISCORD_WEBHOOK_PATH_RE = /^\/api\/webhooks\/([0-9]{10,25})\/([A-Za-z0-9_-]{20,120})$/;

function getSafeDiscordWebhookUrl(urlString: string): URL {
  const url = new URL(urlString);

  if (url.protocol !== "https:" || url.username || url.password || url.port) {
    throw new Error("Invalid Discord webhook URL");
  }

  const baseOrigin = getSafeDiscordWebhookOrigin(url.hostname);

  const pathMatch = DISCORD_WEBHOOK_PATH_RE.exec(url.pathname);
  if (!pathMatch) {
    throw new Error("Invalid path for Discord webhook URL");
  }

  const webhookId = BigInt(pathMatch[1]).toString();
  const webhookToken = encodeURIComponent(pathMatch[2]);
  return new URL(`/api/webhooks/${webhookId}/${webhookToken}`, baseOrigin);
}

function isAllowedWebhookUrl(urlString: string): boolean {
  try {
    getSafeDiscordWebhookUrl(urlString);
    return true;
  } catch {
    return false;
  }
}

export function adminSettingsRoutes(fastify: FastifyInstance) {
  // Mettre à jour un paramètre
  fastify.post("/update", { preHandler: [requireAuth] }, async function (request, reply) {
    const ok = await ensurePermission(request, reply, "MANAGE_SITE_SETTINGS");
    if (!ok) return;

    const { key, value } = request.body as { key: string; value: string };

    // Validation des clés autorisées
    const validKeys = [
      "discord_webhook_patchnotes",
      "discord_webhook_quota_alerts",
      "discord_alerts_enabled",
      "email_economy_mode_enabled"
    ];

    if (!validKeys.includes(key)) {
      return reply.code(400).send({ error: "invalid_key" });
    }

    // Validation URL pour les webhooks
    if (key.startsWith("discord_webhook_") && value) {
      if (!isAllowedWebhookUrl(value)) {
        return reply.code(400).send({ error: "invalid_webhook_url" });
      }
    }

    // Upsert du paramètre
    await prisma.siteSetting.upsert({
      where: { key },
      update: { value },
      create: { key, value }
    });

    await logAdminAction(
      request.currentUser!.id,
      "UPDATE_SITE_SETTING",
      key,
      { key, newValue: value },
      request.ip
    );

    return reply.send({ success: true });
  });

  // Test d'un webhook Discord
  fastify.post("/test-webhook", { preHandler: [requireAuth] }, async function (request, reply) {
    const ok = await ensurePermission(request, reply, "MANAGE_SITE_SETTINGS");
    if (!ok) return;

    const { webhookUrl, type } = request.body as { webhookUrl: string; type: "patchnotes" | "quota" };

    if (!webhookUrl) {
      return reply.code(400).send({ error: "webhook_url_required" });
    }

    if (!isAllowedWebhookUrl(webhookUrl)) {
      return reply.code(400).send({ error: "invalid_webhook_url" });
    }

    // Envoi d'un message de test
    const testEmbed = {
      title: type === "patchnotes" ? "🎉 Test Webhook Patchnotes" : "⚠️ Test Webhook Alertes Quota",
      description: type === "patchnotes"
        ? "Ce webhook fonctionnera pour les annonces de nouvelles versions."
        : "Ce webhook fonctionnera pour les alertes de quota d'emails.",
      color: type === "patchnotes" ? 0x5865F2 : 0xFBBF24,
      timestamp: new Date().toISOString(),
      footer: {
        text: `Plinkk Admin • Testé par ${request.currentUser!.userName}`
      }
    };

    try {
      const safeWebhookUrl = getSafeDiscordWebhookUrl(webhookUrl);
      const response = await fetch(safeWebhookUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          embeds: [testEmbed]
        })
      });

      if (!response.ok) {
        const errorText = await response.text();
        return reply.code(400).send({ error: "webhook_failed", details: errorText });
      }

      await logAdminAction(
        request.currentUser!.id,
        "TEST_DISCORD_WEBHOOK",
        type,
        { type },
        request.ip
      );

      return reply.send({ success: true });
    } catch (error: any) {
      return reply.code(500).send({ error: "network_error", message: error.message });
    }
  });
}

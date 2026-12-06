import type { FastifyInstance } from "fastify";
import net from "node:net";
import { ensurePermission } from "../../../lib/permissions";
import { logAdminAction } from "../../../lib/adminLogger";
import { requireAuth } from "../../../middleware/auth";
import { prisma } from "@plinkk/prisma";

const ALLOWED_WEBHOOK_HOSTS = ["discord.com", "discordapp.com"] as const;

function isPrivateOrLocalHost(hostname: string): boolean {
  const normalized = hostname.toLowerCase().replace(/^\[|\]$/g, "");
  if (
    !normalized ||
    normalized === "localhost" ||
    normalized.endsWith(".localhost") ||
    normalized.endsWith(".local") ||
    normalized.endsWith(".internal")
  ) {
    return true;
  }
  return net.isIP(normalized) !== 0;
}

function getSafeDiscordWebhookUrl(urlString: string): string {
  const url = new URL(urlString);

  if (url.protocol !== "https:") {
    throw new Error("Invalid protocol for Discord webhook URL");
  }

  if (url.username || url.password || url.port) {
    throw new Error("Invalid credentials or port for Discord webhook URL");
  }

  const hostname = url.hostname.toLowerCase();
  if (isPrivateOrLocalHost(hostname)) {
    throw new Error("Local or private host is not allowed for Discord webhook URL");
  }

  const matchedBaseHost = ALLOWED_WEBHOOK_HOSTS.find(
    (h) => hostname === h || hostname.endsWith("." + h)
  );
  if (!matchedBaseHost) {
    throw new Error("Invalid host for Discord webhook URL");
  }

  if (!url.pathname.startsWith("/api/webhooks/")) {
    throw new Error("Invalid path for Discord webhook URL");
  }

  let safeHost: string;
  if (hostname === matchedBaseHost) {
    safeHost = matchedBaseHost;
  } else if (/^[a-z0-9-]+(\.[a-z0-9-]+)*$/.test(hostname)) {
    safeHost = hostname;
  } else {
    throw new Error("Invalid subdomain for Discord webhook URL");
  }

  return new URL(`${url.pathname}${url.search}`, `https://${safeHost}`).toString();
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

import { redirect, error } from "@sveltejs/kit";
import type { RequestHandler } from "./$types.js";
import { prisma } from "@plinkk/prisma";
import { shouldRecordLinkClick } from "$lib/server/ipRateLimit";

function isSafeRedirectUrl(rawUrl: string): boolean {
  if (rawUrl.startsWith("/") && !rawUrl.startsWith("//") && !rawUrl.includes("\\")) {
    return true;
  }
  try {
    const parsed = new URL(rawUrl);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

export const GET: RequestHandler = async ({ params, getClientAddress }) => {
  const { linkId } = params;
  if (!linkId || linkId.length > 64 || !/^[a-zA-Z0-9_-]+$/.test(linkId)) {
    error(400, "Identifiant de lien invalide");
  }

  const link = await prisma.link.findUnique({
    where: { id: linkId },
    select: { id: true, url: true, plinkkId: true, userId: true, plinkk: { select: { isActive: true } } },
  });

  if (!link || (link.plinkk && !link.plinkk.isActive)) {
    error(404, "Lien introuvable");
  }

  if (!isSafeRedirectUrl(link.url)) {
    error(400, "URL de redirection invalide");
  }

  const clientIp = getClientAddress();
  if (shouldRecordLinkClick(clientIp, linkId)) {
    const now = new Date();
    const dateObj = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));

    const tasks: Promise<unknown>[] = [
      prisma.link.update({
        where: { id: linkId },
        data: { clicks: { increment: 1 } },
      }),
      prisma.linkClickDaily.upsert({
        where: { linkId_date: { linkId, date: dateObj } },
        create: { linkId, date: dateObj, count: 1 },
        update: { count: { increment: 1 } },
      }),
    ];

    if (link.plinkkId) {
      tasks.push(
        prisma.pageStat.create({
          data: {
            plinkkId: link.plinkkId,
            eventType: "click",
            ip: clientIp,
            meta: { linkId, userId: link.userId },
          },
        }),
      );
    }

    await Promise.allSettled(tasks);
  }

  redirect(302, link.url);
};

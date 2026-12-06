import { redirect, error } from "@sveltejs/kit";
import type { RequestHandler } from "./$types.js";
import { prisma } from "@plinkk/prisma";
import { shouldRecordLinkClick } from "$lib/server/ipRateLimit";

export const GET: RequestHandler = async ({ params, getClientAddress }) => {
  const { linkId } = params;
  const link = await prisma.link.findUnique({
    where: { id: linkId },
    select: { id: true, url: true, plinkkId: true, userId: true },
  });

  if (!link) {
    error(404, "Lien introuvable");
  }

  const clientIp = getClientAddress();
  if (shouldRecordLinkClick(clientIp, linkId)) {
    await prisma.link.update({
      where: { id: linkId },
      data: { clicks: { increment: 1 } },
    });

    const now = new Date();
    const date = now.toISOString().slice(0, 10);
    try {
      await prisma.$executeRawUnsafe(
        'INSERT INTO "LinkClickDaily" ("linkId","date","count") VALUES (?,?,1) ON CONFLICT("linkId","date") DO UPDATE SET "count" = "count" + 1',
        linkId,
        date,
      );
    } catch (cause) {
      console.warn("LinkClickDaily failed", cause);
    }

    if (link.plinkkId) {
      await prisma.pageStat.create({
        data: {
          plinkkId: link.plinkkId,
          eventType: "click",
          ip: clientIp,
          meta: { linkId, userId: link.userId },
        },
      });
    }
  }

  redirect(302, link.url);
};

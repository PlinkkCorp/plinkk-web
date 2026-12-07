import { prisma } from "@plinkk/prisma";
import type { PageServerLoad } from "./$types.js";

const PARTNERS_CACHE_TTL_MS = 60_000;
let partnersCache: { value: any; expiresAt: number } | null = null;

export const load: PageServerLoad = async ({ setHeaders }) => {
  const nowMs = Date.now();
  setHeaders({ "cache-control": "public, max-age=30, stale-while-revalidate=120" });

  if (partnersCache && partnersCache.expiresAt > nowMs) {
    return partnersCache.value;
  }

  try {
    const partners = await prisma.partner.findMany({
      where: { isActive: true },
      include: {
        quests: {
          where: { isActive: true },
        },
      },
      orderBy: { order: "asc" },
    });

    const partnerIds = partners.map((p) => p.id);
    const quests = partners.flatMap((p) =>
      p.quests.map((q) => ({ id: q.id, partnerId: p.id })),
    );
    const questIds = quests.map((q) => q.id);

    const [statsAgg, userQuestSums] = await Promise.all([
      partnerIds.length > 0
        ? prisma.partnerStatDaily.groupBy({
            by: ["partnerId"],
            where: { partnerId: { in: partnerIds } },
            _sum: { views: true, clicks: true },
          })
        : Promise.resolve([]),
      questIds.length > 0
        ? prisma.userQuest.groupBy({
            by: ["partnerQuestId"],
            where: { partnerQuestId: { in: questIds } },
            _sum: { gemsRewarded: true },
          })
        : Promise.resolve([]),
    ]);

    const statsMap = new Map<string, { views: number; clicks: number }>();
    statsAgg.forEach((s) => {
      statsMap.set(s.partnerId, {
        views: s._sum.views || 0,
        clicks: s._sum.clicks || 0,
      });
    });

    const questToPartner = new Map<string, string>();
    quests.forEach((q) => questToPartner.set(q.id, q.partnerId));

    const gemsMap = new Map<string, number>();
    userQuestSums.forEach((uq) => {
      const pid = questToPartner.get(uq.partnerQuestId);
      if (!pid) return;
      const current = gemsMap.get(pid) || 0;
      gemsMap.set(pid, current + (uq._sum.gemsRewarded || 0));
    });

    const partnersWithStats = partners.map((p) => {
      const s = statsMap.get(p.id) || { views: 0, clicks: 0 };
      return {
        ...p,
        stats: {
          views: s.views,
          clicks: s.clicks,
          gemsAwarded: gemsMap.get(p.id) || 0,
        },
      };
    });

    const payload = {
      partners: partnersWithStats,
      userQuests: [] as string[],
      plinkkGems: 0,
    };
    partnersCache = { value: payload, expiresAt: nowMs + PARTNERS_CACHE_TTL_MS };
    return payload;
  } catch (e) {
    return {
      partners: [],
      userQuests: [] as string[],
      plinkkGems: 0,
      error: "An error occurred while fetching partners",
    };
  }
};

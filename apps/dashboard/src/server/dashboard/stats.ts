import type { FastifyInstance } from "fastify";
import { prisma } from "@plinkk/prisma";
import { requireAuth } from "../../middleware/auth";
import { getMaxStatsDays } from "@plinkk/shared";

export function dashboardStatsRoutes(fastify: FastifyInstance) {
  fastify.get("/views", { preHandler: [requireAuth] }, async function (request, reply) {
    const userId = request.userId!;
    const { from, to, granularity = "day", plinkkId: qPlinkkId } = request.query as { from?: string; to?: string; granularity?: "day" | "hour" | "minute" | "second"; plinkkId?: string };

    // Charger l'utilisateur pour vérifier les limites premium
    const user = await prisma.user.findUnique({ where: { id: userId }, include: { role: true } });
    const maxDays = getMaxStatsDays(user);

    const now = new Date();
    const end = to ? new Date(to) : now;
    let start = from ? new Date(from) : new Date(end.getTime() - 29 * 86400000);

    // Limiter la plage de dates selon le statut premium
    const maxStart = new Date(end.getTime() - (maxDays - 1) * 86400000);
    if (start < maxStart) start = maxStart;

    const fmt = (dt: Date, gran = granularity) => {
      const y = dt.getUTCFullYear();
      const m = String(dt.getUTCMonth() + 1).padStart(2, "0");
      const d = String(dt.getUTCDate()).padStart(2, "0");
      const h = String(dt.getUTCHours()).padStart(2, "0");
      const min = String(dt.getUTCMinutes()).padStart(2, "0");
      const s = String(dt.getUTCSeconds()).padStart(2, "0");
      if (gran === "second") return `${y}-${m}-${d} ${h}:${min}:${s}`;
      if (gran === "minute") return `${y}-${m}-${d} ${h}:${min}:00`;
      if (gran === "hour") return `${y}-${m}-${d} ${h}:00:00`;
      return `${y}-${m}-${d}`;
    };
    const s = fmt(start, "day");
    const e = fmt(end, "day");

    try {
      let rows: Array<{ date: string | Date; count: number }> = [];

      if (granularity === "day") {
        if (qPlinkkId) {
          // Use plinkkViewDaily for a specific plinkk (overview chart)
          const verifyOwner = await prisma.plinkk.findFirst({ where: { id: qPlinkkId, userId } });
          if (verifyOwner) {
            rows = (await prisma.plinkkViewDaily.findMany({
              where: { plinkkId: qPlinkkId, date: { gte: start, lte: end } },
              select: { date: true, count: true },
              orderBy: { date: "asc" },
            })).map(r => ({ date: r.date, count: Number(r.count) }));
          }
        } else {
          await prisma.$executeRawUnsafe(
            'CREATE TABLE IF NOT EXISTS "UserViewDaily" ("userId" TEXT NOT NULL, "date" TEXT NOT NULL, "count" INTEGER NOT NULL DEFAULT 0, PRIMARY KEY ("userId","date"))'
          );
          rows = await prisma.$queryRaw<Array<{ date: string; count: number }>>`
            SELECT "date", "count"
            FROM "UserViewDaily"
            WHERE "userId" = ${userId} AND "date" BETWEEN ${s} AND ${e}
            ORDER BY "date" ASC
          `;
        }
      } else {
        // Find raw events for finer granularity
        // Need to query plinkks from this user first
        const userPlinkks = await prisma.plinkk.findMany({ where: { userId }, select: { id: true } });
        const plinkkIds = userPlinkks.map(p => p.id);

        if (plinkkIds.length > 0) {
          const rawEvents = await prisma.pageStat.findMany({
            where: {
              plinkkId: { in: plinkkIds },
              eventType: "view",
              createdAt: { gte: start, lte: end }
            },
            select: { createdAt: true }
          });

          rows = rawEvents.map(ev => ({ date: ev.createdAt, count: 1 }));
        }
      }

      const byDate = new Map<string, number>();
      for (const r of rows) {
        const key = fmt(new Date(r.date));
        byDate.set(key, (byDate.get(key) || 0) + Number(r.count || 1));
      }

      const series: { date: string; count: number }[] = [];
      let step = 86400000;
      if (granularity === "hour") step = 3600000;
      else if (granularity === "minute") step = 60000;
      else if (granularity === "second") step = 1000;

      const limit = 10000;
      let count = 0;
      for (let t = new Date(start.getTime()); t <= end && count < limit; t = new Date(t.getTime() + step)) {
        const key = fmt(t);
        series.push({ date: key, count: byDate.get(key) || 0 });
        count++;
      }
      return reply.send({ from: s, to: e, series });
    } catch (err) {
      request.log?.error({ err }, "Failed to query daily views");
      return reply.code(500).send({ error: "internal_error" });
    }
  });

  fastify.get("/clicks", { preHandler: [requireAuth] }, async function (request, reply) {
    const userId = request.userId!;
    const { from, to, granularity = "day" } = request.query as { from?: string; to?: string; granularity?: "day" | "hour" | "minute" | "second" };

    // Charger l'utilisateur pour vérifier les limites premium
    const user = await prisma.user.findUnique({ where: { id: userId }, include: { role: true } });
    const maxDays = getMaxStatsDays(user);

    const now = new Date();
    const end = to ? new Date(to) : now;
    let start = from ? new Date(from) : new Date(end.getTime() - 29 * 86400000);

    // Limiter la plage de dates selon le statut premium
    const maxStart = new Date(end.getTime() - (maxDays - 1) * 86400000);
    if (start < maxStart) start = maxStart;

    const fmt = (dt: Date, gran = granularity) => {
      const y = dt.getUTCFullYear();
      const m = String(dt.getUTCMonth() + 1).padStart(2, "0");
      const d = String(dt.getUTCDate()).padStart(2, "0");
      const h = String(dt.getUTCHours()).padStart(2, "0");
      const min = String(dt.getUTCMinutes()).padStart(2, "0");
      const s = String(dt.getUTCSeconds()).padStart(2, "0");
      if (gran === "second") return `${y}-${m}-${d} ${h}:${min}:${s}`;
      if (gran === "minute") return `${y}-${m}-${d} ${h}:${min}:00`;
      if (gran === "hour") return `${y}-${m}-${d} ${h}:00:00`;
      return `${y}-${m}-${d}`;
    };
    const s = fmt(start, "day");
    const e = fmt(end, "day");

    try {
      const linkIds = (await prisma.link.findMany({ where: { userId }, select: { id: true } })).map((x) => x.id);
      if (linkIds.length === 0) return reply.send({ from: s, to: e, series: [] });

      let rows: Array<{ date: string | Date; count: number }> = [];

      if (granularity === "day") {
        rows = (
          await prisma.linkClickDaily.groupBy({
            by: ["date"],
            where: { linkId: { in: linkIds }, date: { gte: start, lte: end } },
            _sum: { count: true },
            orderBy: { date: "asc" },
          })
        ).map((r) => ({ date: r.date, count: r._sum.count ?? 0 }));
      } else {
        const userPlinkks = await prisma.plinkk.findMany({ where: { userId }, select: { id: true } });
        const plinkkIds = userPlinkks.map(p => p.id);

        if (plinkkIds.length > 0) {
          const rawEvents = await prisma.pageStat.findMany({
            where: {
              plinkkId: { in: plinkkIds },
              eventType: "click",
              createdAt: { gte: start, lte: end }
            },
            select: { createdAt: true }
          });
          rows = rawEvents.map(ev => ({ date: ev.createdAt, count: 1 }));
        }
      }

      const byDate = new Map<string, number>();
      for (const r of rows) {
        const key = fmt(new Date(r.date));
        byDate.set(key, (byDate.get(key) || 0) + Number(r.count || 1));
      }

      const series: { date: string; count: number }[] = [];
      let step = 86400000;
      if (granularity === "hour") step = 3600000;
      else if (granularity === "minute") step = 60000;
      else if (granularity === "second") step = 1000;

      const limit = 10000;
      let count = 0;
      for (let t = new Date(start.getTime()); t <= end && count < limit; t = new Date(t.getTime() + step)) {
        const key = fmt(t);
        series.push({ date: key, count: byDate.get(key) || 0 });
        count++;
      }
      return reply.send({ from: s, to: e, series });
    } catch (err) {
      request.log?.error({ err }, "Failed to query daily clicks");
      return reply.code(500).send({ error: "internal_error" });
    }
  });

  fastify.get("/qr-scans", { preHandler: [requireAuth] }, async function (request, reply) {
    const userId = request.userId!;
    const {
      from,
      to,
      granularity = "day",
      plinkkId: qPlinkkId,
    } = request.query as {
      from?: string;
      to?: string;
      granularity?: "day" | "hour" | "minute" | "second";
      plinkkId?: string;
    };

    const user = await prisma.user.findUnique({ where: { id: userId }, include: { role: true } });
    const maxDays = getMaxStatsDays(user);

    const now = new Date();
    const end = to ? new Date(to) : now;
    let start = from ? new Date(from) : new Date(end.getTime() - 29 * 86400000);

    const maxStart = new Date(end.getTime() - (maxDays - 1) * 86400000);
    if (start < maxStart) start = maxStart;

    const fmt = (dt: Date, gran = granularity) => {
      const y = dt.getUTCFullYear();
      const m = String(dt.getUTCMonth() + 1).padStart(2, "0");
      const d = String(dt.getUTCDate()).padStart(2, "0");
      const h = String(dt.getUTCHours()).padStart(2, "0");
      const min = String(dt.getUTCMinutes()).padStart(2, "0");
      const s = String(dt.getUTCSeconds()).padStart(2, "0");
      if (gran === "second") return `${y}-${m}-${d} ${h}:${min}:${s}`;
      if (gran === "minute") return `${y}-${m}-${d} ${h}:${min}:00`;
      if (gran === "hour") return `${y}-${m}-${d} ${h}:00:00`;
      return `${y}-${m}-${d}`;
    };
    const s = fmt(start, "day");
    const e = fmt(end, "day");

    try {
      if (qPlinkkId) {
        const owns = await prisma.plinkk.findFirst({ where: { id: qPlinkkId, userId }, select: { id: true } });
        if (!owns) return reply.code(403).send({ error: "forbidden" });
      }

      const where = {
        ...(qPlinkkId ? { plinkkId: qPlinkkId } : { userId }),
        scannedAt: { gte: start, lte: end },
      };

      const rows = await prisma.qrCodeScan.findMany({
        where,
        select: { scannedAt: true },
      });

      const byDate = new Map<string, number>();
      for (const row of rows) {
        const key = fmt(new Date(row.scannedAt));
        byDate.set(key, (byDate.get(key) || 0) + 1);
      }

      const series: { date: string; count: number }[] = [];
      let step = 86400000;
      if (granularity === "hour") step = 3600000;
      else if (granularity === "minute") step = 60000;
      else if (granularity === "second") step = 1000;

      const limit = 10000;
      let count = 0;
      for (let t = new Date(start.getTime()); t <= end && count < limit; t = new Date(t.getTime() + step)) {
        const key = fmt(t);
        series.push({ date: key, count: byDate.get(key) || 0 });
        count++;
      }

      return reply.send({ from: s, to: e, series });
    } catch (err) {
      request.log?.error({ err }, "Failed to query qr scans");
      return reply.code(500).send({ error: "internal_error" });
    }
  });
}

import { prisma } from "@plinkk/prisma";
import builtInThemes from "./builtInThemes";
import { builtInThemesTypes, coerceThemeData } from "./theme";

// const prisma = new PrismaClient()

const THEME_CACHE_TTL_MS = 60_000;
const themeCache = new Map<string, { value: { builtIns: builtInThemesTypes[]; theme: any[] }; expiresAt: number }>();

export async function generateTheme(userId?: string) {
  const cacheKey = userId || "__anon__";
  const now = Date.now();
  const cached = themeCache.get(cacheKey);
  if (cached && cached.expiresAt > now) {
    return cached.value;
  }

  let builtIns: builtInThemesTypes[] = [];
  try {
    if (Array.isArray(builtInThemes)) builtIns = builtInThemes;
  } catch (e) {
    builtIns = [];
  }

  const [community, mine] = await Promise.all([
    prisma.theme.findMany({
      where: {
        status: "APPROVED",
        isPrivate: false,
        ...(userId ? { authorId: { not: userId } } : {}),
      },
      select: {
        id: true,
        name: true,
        description: true,
        data: true,
        author: { select: { id: true, userName: true } },
      },
      orderBy: { createdAt: "asc" },
    }),
    userId && typeof userId === "string"
      ? prisma.theme.findMany({
          where: { authorId: userId, status: "APPROVED" },
          select: {
            id: true,
            name: true,
            description: true,
            data: true,
            author: { select: { id: true, userName: true } },
          },
          orderBy: { createdAt: "asc" },
        })
      : Promise.resolve([]),
  ]);

  const list = [];
  for (const t of community) {
    let full;
    try {
      full = coerceThemeData(t.data);
    } catch {
      full = t.data;
    }
    list.push({
      id: t.id,
      name: t.name,
      description: t.description || "",
      source: "community",
      author: t.author,
      ...(full || {}),
    });
  }

  for (const t of mine) {
    let full;
    try {
      full = coerceThemeData(t.data);
    } catch {
      full = t.data;
    }
    list.push({
      id: t.id,
      name: t.name,
      description: t.description || "",
      source: "mine",
      author: t.author,
      ...(full || {}),
    });
  }

  const result = { builtIns, theme: list };
  if (themeCache.size >= 200) {
    const firstKey = themeCache.keys().next().value;
    if (firstKey) themeCache.delete(firstKey);
  }
  themeCache.set(cacheKey, { value: result, expiresAt: now + THEME_CACHE_TTL_MS });
  return result;
}

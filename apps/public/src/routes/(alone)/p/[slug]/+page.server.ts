import { error } from "@sveltejs/kit";
import type { PageServerLoad } from "./$types.js";
import { prisma } from "@plinkk/prisma";
import { filterScheduledLinks, generateTheme } from "@plinkk/shared";
import {
  getPublicProfileIdentifier,
  resolvePublicProfile,
} from "$lib/server/resolvePublicProfile";
import { verifyUnlockToken } from "$lib/server/unlockCookie";

const PROFILE_CACHE_TTL_MS = 30_000;
const profileCache = new Map<string, { value: any; expiresAt: number }>();

export const load: PageServerLoad = async ({ params, url, cookies, locals, setHeaders }) => {
  const { slug } = params;
  const identifier = url.searchParams.get("identifier") || undefined;
  const isPreview = Boolean(url.searchParams.get("preview"));
  const cacheKey = `${slug}:${identifier ?? ""}`;
  const nowMs = Date.now();

  if (!locals.user && !isPreview) {
    const cached = profileCache.get(cacheKey);
    if (cached && cached.expiresAt > nowMs) {
      setHeaders({ "cache-control": "public, max-age=30, stale-while-revalidate=120" });
      return cached.value as typeof commonData & {
        links: any[];
        labels: any[];
        bgColor: any[];
        neonColor: any[];
        socialIcon: any[];
        cosmetics: any;
        statusBar: any;
        category: any[];
        settings: any;
        theme: any;
      };
    }
  }

  const requestContext = {
    query: { preview: url.searchParams.get("preview") ?? undefined },
    session: {
      get: (name: string) =>
        name === "data" ? locals.user?.id : undefined,
    },
  };
  const resolved = await resolvePublicProfile(slug, identifier, requestContext);

  if (resolved.status !== 200) {
    error(resolved.status, "Page introuvable ou inaccessible.");
  }

  const { passwordHash: _passwordHash, ...safePage } = resolved.page;
  const formIdentifier = getPublicProfileIdentifier(resolved.page);
  const commonData = {
    page: safePage,
    user: { ...resolved.user, email: null as string | null },
    links: [],
    labels: [],
    bgColor: [],
    neonColor: [],
    socialIcon: [],
    cosmetics: null,
    statusBar: null,
    category: [],
    settings: null,
    isOwner: resolved.isOwner,
    publicPath: resolved.page.slug || resolved.user.id,
    theme: null,
    isBanned: false,
    banReason: null,
    banUntil: null,
    isPasswordProtected: false,
    passwordError: null,
    formUsername: resolved.user.id,
    formIdentifier,
  };

  const unlocked = verifyUnlockToken(
    resolved.page.id,
    cookies.get(`plinkk_unlocked_${resolved.page.id}`),
  );
  const needsPassword =
    resolved.isPasswordProtected && !resolved.isOwner && !unlocked;

  // Fetch account email (for ban check) and, if unlocked, full profile in parallel
  const [account, fullPage, cosmetics, themesPayload] = await Promise.all([
    prisma.user.findUnique({
      where: { id: resolved.user.id },
      select: { email: true },
    }),
    needsPassword
      ? Promise.resolve(null)
      : prisma.plinkk.findUnique({
          where: { id: resolved.page.id },
          include: {
            links: { orderBy: { index: "asc" } },
            labels: true,
            background: true,
            neonColors: true,
            socialIcons: true,
            statusbar: true,
            categories: { orderBy: { order: "asc" } },
            settings: true,
          },
        }),
    needsPassword
      ? Promise.resolve(null)
      : prisma.cosmetic.findUnique({
          where: { userId: resolved.user.id },
        }),
    needsPassword ? Promise.resolve(null) : generateTheme(resolved.user.id),
  ]);

  if (account?.email) {
    const ban = await prisma.bannedEmail.findFirst({
      where: { email: account.email, revoquedAt: null },
    });

    if (ban) {
      const active =
        ban.time == null ||
        ban.time < 0 ||
        new Date(ban.createdAt).getTime() + ban.time * 60_000 > Date.now();

      if (active) {
        const until =
          typeof ban.time === "number" && ban.time > 0
            ? new Date(
                new Date(ban.createdAt).getTime() + ban.time * 60_000,
              ).toISOString()
            : null;
        return {
          ...commonData,
          isBanned: true,
          banReason: ban.reason || "Violation des règles",
          banUntil: until,
        };
      }
    }
  }

  if (needsPassword) {
    const passwordErrorCode = url.searchParams.get("passwordError");
    const passwordError =
      passwordErrorCode === "required"
        ? "Mot de passe requis"
        : passwordErrorCode === "incorrect"
          ? "Mot de passe incorrect"
          : passwordErrorCode === "rate_limited"
            ? "Trop de tentatives. Réessayez plus tard."
            : null;

    return {
      ...commonData,
      isPasswordProtected: true,
      passwordError,
    };
  }

  const allLinks = fullPage?.links ?? [];
  const labels = fullPage?.labels ?? [];
  const bgColor = fullPage?.background ?? [];
  const neonColor = fullPage?.neonColors ?? [];
  const socialIcon = fullPage?.socialIcons ?? [];
  const statusBar = fullPage?.statusbar ?? null;
  const category = fullPage?.categories ?? [];
  const settings = fullPage?.settings ?? null;

  const activeCategoryIds = new Set(
    category.filter((item) => item.isActive !== false).map((item) => item.id),
  );
  const links = filterScheduledLinks(allLinks).filter(
    (link) => !link.categoryId || activeCategoryIds.has(link.categoryId),
  );
  const themes = themesPayload
    ? [...themesPayload.builtIns, ...themesPayload.theme]
    : [];
  const theme = themes[settings?.selectedThemeIndex ?? 0] ?? null;

  const payload = {
    ...commonData,
    user: {
      ...resolved.user,
      email: settings?.affichageEmail || resolved.user.publicEmail || null,
    },
    links,
    labels,
    bgColor,
    neonColor,
    socialIcon,
    cosmetics,
    statusBar,
    category,
    settings,
    theme,
  };

  if (!resolved.isOwner && !resolved.isPasswordProtected && !isPreview) {
    if (profileCache.size >= 500) {
      const firstKey = profileCache.keys().next().value;
      if (firstKey) profileCache.delete(firstKey);
    }
    profileCache.set(cacheKey, { value: payload, expiresAt: nowMs + PROFILE_CACHE_TTL_MS });
    setHeaders({ "cache-control": "public, max-age=30, stale-while-revalidate=120" });
  }

  return payload;
};

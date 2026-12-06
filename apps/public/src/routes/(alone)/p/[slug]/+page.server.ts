import { error } from "@sveltejs/kit";
import type { PageServerLoad } from "./$types.js";
import { prisma } from "@plinkk/prisma";
import { filterScheduledLinks, generateTheme } from "@plinkk/shared";
import {
  getPublicProfileIdentifier,
  resolvePublicProfile,
} from "$lib/server/resolvePublicProfile";

export const load: PageServerLoad = async ({ params, url, cookies, locals }) => {
  const { slug } = params;
  const identifier = url.searchParams.get("identifier") || undefined;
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

  const formIdentifier = getPublicProfileIdentifier(resolved.page);
  const commonData = {
    page: resolved.page,
    user: resolved.user,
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

  const account = await prisma.user.findUnique({
    where: { id: resolved.user.id },
    select: { email: true },
  });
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

  const unlocked =
    cookies.get(`plinkk_unlocked_${resolved.page.id}`) === "1";
  if (resolved.isPasswordProtected && !resolved.isOwner && !unlocked) {
    const passwordErrorCode = url.searchParams.get("passwordError");
    const passwordError =
      passwordErrorCode === "required"
        ? "Mot de passe requis"
        : passwordErrorCode === "incorrect"
          ? "Mot de passe incorrect"
          : null;

    return {
      ...commonData,
      isPasswordProtected: true,
      passwordError,
    };
  }

  const [
    allLinks,
    labels,
    bgColor,
    neonColor,
    socialIcon,
    statusBar,
    category,
    settings,
    themesPayload,
    cosmetics,
  ] = await Promise.all([
    prisma.link.findMany({
      where: { plinkkId: resolved.page.id, userId: resolved.user.id },
      orderBy: { index: "asc" },
    }),
    prisma.label.findMany({
      where: { userId: resolved.user.id, plinkkId: resolved.page.id },
    }),
    prisma.backgroundColor.findMany({
      where: { userId: resolved.user.id, plinkkId: resolved.page.id },
    }),
    prisma.neonColor.findMany({
      where: { userId: resolved.user.id, plinkkId: resolved.page.id },
    }),
    prisma.socialIcon.findMany({
      where: { userId: resolved.user.id, plinkkId: resolved.page.id },
    }),
    prisma.plinkkStatusbar.findUnique({
      where: { plinkkId: resolved.page.id },
    }),
    prisma.category.findMany({
      where: { plinkkId: resolved.page.id },
      orderBy: { order: "asc" },
    }),
    prisma.plinkkSettings.findUnique({
      where: { plinkkId: resolved.page.id },
    }),
    generateTheme(resolved.user.id),
    prisma.cosmetic.findUnique({
      where: { userId: resolved.user.id },
    }),
  ]);

  const activeCategoryIds = new Set(
    category.filter((item) => item.isActive !== false).map((item) => item.id),
  );
  const links = filterScheduledLinks(allLinks).filter(
    (link) => !link.categoryId || activeCategoryIds.has(link.categoryId),
  );
  const themes = [...themesPayload.builtIns, ...themesPayload.theme];
  const theme = themes[settings?.selectedThemeIndex ?? 0] ?? null;

  return {
    ...commonData,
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
};

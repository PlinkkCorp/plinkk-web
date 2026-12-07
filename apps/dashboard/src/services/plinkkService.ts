import { prisma, type Plinkk } from "@plinkk/prisma";

export async function getPublicPath(userId: string): Promise<string> {
  const defaultPlinkk = await prisma.plinkk.findFirst({
    where: { userId, isDefault: true },
    select: { slug: true },
  });
  return defaultPlinkk?.slug || userId;
}

export async function getPlinkksByUserId(userId: string) {
  return prisma.plinkk.findMany({
    where: { userId },
    include: { settings: true },
    orderBy: [{ isDefault: "desc" }, { index: "asc" }, { createdAt: "asc" }],
  });
}

export async function getPlinkkWithDetails(id: string, userId: string) {
  return prisma.plinkk.findFirst({
    where: { id, userId },
    include: {
      user: {
        select: {
          id: true,
          userName: true,
          email: true,
          publicEmail: true,
          image: true,
          isVerified: true,
          isPartner: true,
          isPremium: true,
        },
      },
      settings: true,
      links: true,
      background: true,
      labels: true,
      neonColors: true,
      socialIcons: true,
      statusbar: true,
      categories: true,
    },
  });
}

export function getSelectedPlinkk(pages: Plinkk[], plinkkId?: string) {
  if (plinkkId) {
    const found = pages.find((p) => p.id === plinkkId);
    if (found) return found;
  }
  return pages.find((p) => p.isDefault) || pages.find((p) => p.index === 0) || pages[0] || null;
}

export function formatPlinkkForView(plinkk: any) {
  if (!plinkk) return null;
  const s = plinkk.settings || {};
  const { passwordHash, ...safePlinkk } = plinkk;
  return {
    ...safePlinkk,
    hasPassword: Boolean(passwordHash),
    affichageEmail: s.affichageEmail ?? null,
    backgroundType: s.backgroundType ?? 'color',
    backgroundImage: s.backgroundImage ?? '',
    backgroundVideo: s.backgroundVideo ?? '',
    canvaEnable: s.canvaEnable ?? 0,
    selectedCanvasIndex: s.selectedCanvasIndex ?? 0,
    selectedThemeIndex: s.selectedThemeIndex ?? 0,
    selectedAnimationIndex: s.selectedAnimationIndex ?? 0,
    selectedAnimationButtonIndex: s.selectedAnimationButtonIndex ?? 0,
    selectedAnimationBackgroundIndex: s.selectedAnimationBackgroundIndex ?? 0,
    fontFamily: s.fontFamily ?? '',
    buttonStyle: s.buttonStyle ?? 'rounded',
  };
}

export function formatPagesForView(pages: any[]) {
  return pages.map((p) => formatPlinkkForView(p));
}

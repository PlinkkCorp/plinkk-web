import { prisma } from "@plinkk/prisma";
import {
  resolvePlinkkPage,
  type PlinkkPageRequestContext,
} from "@plinkk/shared";

export async function resolvePublicProfile(
  username: string,
  identifier: string | undefined,
  request?: PlinkkPageRequestContext,
) {
  if (identifier === undefined) {
    const page = await prisma.plinkk.findFirst({
      where: { slug: username },
      select: { userId: true, slug: true },
    });

    if (page) {
      return resolvePlinkkPage(page.userId, page.slug ?? undefined, request);
    }
  }

  return resolvePlinkkPage(username, identifier, request);
}

export function getPublicProfileIdentifier(page: {
  slug: string | null;
  index: number;
}): string | undefined {
  return page.slug ?? (page.index === 0 ? undefined : String(page.index));
}

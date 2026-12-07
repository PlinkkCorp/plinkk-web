import { redirect } from "@sveltejs/kit";
import type { RequestHandler } from "./$types.js";
import { resolvePublicProfile, getPublicProfileIdentifier } from "$lib/server/resolvePublicProfile";
import { checkPasswordAttemptLimit } from "$lib/server/ipRateLimit";
import { createUnlockToken } from "$lib/server/unlockCookie";

function formString(value: FormDataEntryValue | null): string | undefined {
  return typeof value === "string" && value.length > 0 ? value : undefined;
}

export const POST: RequestHandler = async ({ request, cookies, url, getClientAddress }) => {
  const formData = await request.formData();
  const username = formString(formData.get("username"));
  const identifier = formString(formData.get("identifier"));
  const password = formString(formData.get("password"));

  if (!username) {
    redirect(303, "/");
  }

  const resolved = await resolvePublicProfile(username, identifier);
  if (resolved.status !== 200) {
    redirect(303, "/");
  }

  const targetIdentifier = getPublicProfileIdentifier(resolved.page);
  const targetUserId = resolved.user.id || username;
  const target = `/p/${encodeURIComponent(targetUserId)}${
    targetIdentifier
      ? `?identifier=${encodeURIComponent(targetIdentifier)}`
      : ""
  }`;

  if (!resolved.isPasswordProtected || resolved.isOwner) {
    redirect(303, target);
  }

  if (!checkPasswordAttemptLimit(getClientAddress(), resolved.page.id)) {
    redirect(303, `${target}${target.includes("?") ? "&" : "?"}passwordError=rate_limited`);
  }

  if (!password) {
    redirect(303, `${target}${target.includes("?") ? "&" : "?"}passwordError=required`);
  }

  const valid = await Bun.password.verify(password, resolved.page.passwordHash || "");
  if (!valid) {
    redirect(303, `${target}${target.includes("?") ? "&" : "?"}passwordError=incorrect`);
  }

  cookies.set(`plinkk_unlocked_${resolved.page.id}`, createUnlockToken(resolved.page.id), {
    path: "/",
    httpOnly: true,
    sameSite: "lax",
    secure: url.protocol === "https:",
    maxAge: 24 * 60 * 60,
  });

  redirect(303, target);
};

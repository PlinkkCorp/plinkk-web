import crypto from "node:crypto";
import { env } from "$env/dynamic/private";

const UNLOCK_TTL_MS = 24 * 60 * 60 * 1000;
const FALLBACK_SECRET = crypto.randomBytes(32).toString("hex");

function getSigningSecret(): string {
  return env.SESSION_SECRET_KEY || env.SESSION_SECRET || env.AUTH_SECRET || FALLBACK_SECRET;
}

function signPayload(payload: string): string {
  return crypto
    .createHmac("sha256", getSigningSecret())
    .update(payload)
    .digest("base64url");
}

export function createUnlockToken(pageId: string): string {
  const expiresAt = Date.now() + UNLOCK_TTL_MS;
  const payload = `${pageId}.${expiresAt}`;
  const sig = signPayload(payload);
  return `${expiresAt}.${sig}`;
}

export function verifyUnlockToken(pageId: string, token: string | undefined): boolean {
  if (!token || typeof token !== "string") return false;
  const dotIdx = token.indexOf(".");
  if (dotIdx <= 0) return false;

  const expiresStr = token.slice(0, dotIdx);
  const sig = token.slice(dotIdx + 1);
  const expiresAt = Number(expiresStr);
  if (!Number.isFinite(expiresAt) || expiresAt < Date.now()) {
    return false;
  }

  const expectedSig = signPayload(`${pageId}.${expiresStr}`);
  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length) return false;
  return crypto.timingSafeEqual(sigBuf, expectedBuf);
}

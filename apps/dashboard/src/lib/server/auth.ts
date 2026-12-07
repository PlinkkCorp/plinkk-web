import crypto from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { prisma } from '@plinkk/prisma';
import type { RequestEvent } from '@sveltejs/kit';

export const SESSION_COOKIE_NAME = 'plinkk-session';
const TOTP_TOKEN_TTL_MS = 5 * 60 * 1000;
const TOTP_MAX_ATTEMPTS = 5;
const TOTP_BLOCK_MS = 5 * 60 * 1000;

let fallbackTotpSecret: Buffer | null = null;

function getTotpSigningSecret(): Buffer {
	const envSecret =
		process.env.TOTP_COOKIE_SECRET ||
		process.env.SESSION_SECRET ||
		process.env.JWT_SECRET;
	if (envSecret && envSecret.length >= 16) {
		return crypto.createHash('sha256').update(envSecret).digest();
	}

	const keyFilePath = path.resolve(process.cwd(), 'src/secret-key');
	if (existsSync(keyFilePath)) {
		return crypto.createHash('sha256').update(readFileSync(keyFilePath)).digest();
	}

	if (!fallbackTotpSecret) {
		fallbackTotpSecret = crypto.randomBytes(32);
	}
	return fallbackTotpSecret;
}

/**
 * Restricts post-auth redirects to safe relative paths.
 */
export function sanitizeReturnTo(value: string | null | undefined): string {
	if (!value) return '/';
	const trimmed = value.trim();
	if (!trimmed.startsWith('/') || trimmed.startsWith('//') || trimmed.includes('\\') || /[\x00-\x1f]/.test(trimmed)) {
		return '/';
	}
	return trimmed;
}

/**
 * Creates a short-lived HMAC-SHA256 signed token binding the TOTP step to a user ID.
 */
export function createTotpToken(userId: string): string {
	const exp = Date.now() + TOTP_TOKEN_TTL_MS;
	const payload = Buffer.from(JSON.stringify({ userId, exp }), 'utf8').toString('base64url');
	const sig = crypto
		.createHmac('sha256', getTotpSigningSecret())
		.update(payload)
		.digest('base64url');
	return `${payload}.${sig}`;
}

/**
 * Verifies a signed TOTP cookie token using constant-time comparison and checks expiration.
 */
export function verifyTotpToken(token: string | undefined): string | null {
	if (!token) return null;
	const dotIdx = token.indexOf('.');
	if (dotIdx <= 0) return null;

	const payload = token.slice(0, dotIdx);
	const sig = token.slice(dotIdx + 1);
	if (!payload || !sig) return null;

	const expectedSig = crypto
		.createHmac('sha256', getTotpSigningSecret())
		.update(payload)
		.digest();

	let actualSig: Buffer;
	try {
		actualSig = Buffer.from(sig, 'base64url');
	} catch {
		return null;
	}

	if (actualSig.length !== expectedSig.length) return null;
	if (!crypto.timingSafeEqual(actualSig, expectedSig)) return null;

	try {
		const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
			userId?: unknown;
			exp?: unknown;
		};
		if (
			typeof parsed.userId !== 'string' ||
			!parsed.userId ||
			typeof parsed.exp !== 'number' ||
			parsed.exp <= Date.now()
		) {
			return null;
		}
		return parsed.userId;
	} catch {
		return null;
	}
}

const totpFailures = new Map<string, { count: number; blockedUntil: number }>();

/**
 * Checks whether TOTP verification is temporarily locked for a user/IP key.
 */
export function checkTotpRateLimit(key: string): { allowed: boolean; retryAfterSeconds?: number } {
	const entry = totpFailures.get(key);
	if (!entry) return { allowed: true };

	const now = Date.now();
	if (entry.blockedUntil > now) {
		return {
			allowed: false,
			retryAfterSeconds: Math.max(1, Math.ceil((entry.blockedUntil - now) / 1000))
		};
	}

	if (entry.blockedUntil > 0 && entry.blockedUntil <= now) {
		totpFailures.delete(key);
	}
	return { allowed: true };
}

/**
 * Records a failed TOTP attempt and locks verification temporarily after TOTP_MAX_ATTEMPTS.
 */
export function recordTotpFailure(key: string): { blocked: boolean; attemptsLeft: number } {
	const now = Date.now();
	const current = totpFailures.get(key);
	const nextCount = current && current.blockedUntil <= now ? current.count + 1 : current ? current.count + 1 : 1;

	if (nextCount >= TOTP_MAX_ATTEMPTS) {
		totpFailures.set(key, { count: nextCount, blockedUntil: now + TOTP_BLOCK_MS });
		return { blocked: true, attemptsLeft: 0 };
	}

	totpFailures.set(key, { count: nextCount, blockedUntil: 0 });
	return { blocked: false, attemptsLeft: TOTP_MAX_ATTEMPTS - nextCount };
}

/**
 * Clears TOTP failure tracking after a successful verification.
 */
export function clearTotpFailures(key: string): void {
	totpFailures.delete(key);
}

export async function createUserSession(userId: string, event: RequestEvent) {
	const session = await prisma.session.create({
		data: {
			userId,
			ip: event.getClientAddress(),
			userAgent: event.request.headers.get('user-agent') || 'Unknown',
			expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) // 30 days
		}
	});

	event.cookies.set(SESSION_COOKIE_NAME, session.id, {
		path: '/',
		httpOnly: true,
		sameSite: 'lax',
		secure: process.env.NODE_ENV === 'production',
		maxAge: 60 * 60 * 24 * 30 // 30 days
	});

	return session;
}

export async function validateSession(event: RequestEvent) {
	const sessionId = event.cookies.get(SESSION_COOKIE_NAME);
	if (!sessionId) return null;

	const session = await prisma.session.findUnique({
		where: { id: sessionId },
		include: {
			user: {
				select: {
					id: true,
					userName: true,
					email: true,
					publicEmail: true,
					mustChangePassword: true,
					twoFactorEnabled: true,
					name: true,
					emailVerified: true,
					image: true,
					lastLogin: true,
					createdAt: true,
					updatedAt: true,
					roleId: true,
					rankScore: true,
					isPublic: true,
					views: true,
					isVerified: true,
					isPartner: true,
					selectedCustomThemeId: true,
					slags: true,
					hasPassword: true,
					isPremium: true,
					premiumUntil: true,
					extraPlinkks: true,
					extraRedirects: true,
					extraQrCodes: true,
					showPremiumUi: true,
					premiumSource: true,
					plinkkGems: true,
					gravatarEmailSource: true,
					onboardingCompleted: true,
					role: true
				}
			}
		}
	});

	if (!session || session.expiresAt < new Date()) {
		if (sessionId) event.cookies.delete(SESSION_COOKIE_NAME, { path: '/' });
		return null;
	}

	// Throttle activity updates (once per minute), non-blocking
	const now = new Date();
	const lastActive = session.lastActiveAt ? new Date(session.lastActiveAt) : new Date(0);
	if (now.getTime() - lastActive.getTime() > 60 * 1000) {
		void prisma.session
			.update({
				where: { id: session.id },
				data: {
					lastActiveAt: now,
					currentPath: event.url.pathname
				}
			})
			.catch(() => {});
	}

	return session.user;
}

export async function deleteSession(event: RequestEvent) {
	const sessionId = event.cookies.get(SESSION_COOKIE_NAME);
	if (sessionId) {
		await prisma.session.delete({ where: { id: sessionId } }).catch(() => {});
		event.cookies.delete(SESSION_COOKIE_NAME, { path: '/' });
	}
}

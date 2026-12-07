const MAX_CACHE_ENTRIES = 50_000;
const ipCache = new Map<string, number>();
const passwordAttempts = new Map<string, { count: number; resetAt: number }>();

function cleanupExpiredEntries(maxAgeMs: number) {
	const now = Date.now();
	for (const [key, timestamp] of ipCache.entries()) {
		if (now - timestamp > maxAgeMs) {
			ipCache.delete(key);
		}
	}
	for (const [key, entry] of passwordAttempts.entries()) {
		if (now > entry.resetAt) {
			passwordAttempts.delete(key);
		}
	}
}

// Clean every 10 minutes
setInterval(() => cleanupExpiredEntries(60 * 60 * 1000), 10 * 60 * 1000);

export function shouldTrackByIp(
	clientIp: string,
	type: 'view' | 'click' | 'partner_view' | 'affiliate_click',
	scope: string,
	cooldownMs: number = 60 * 60 * 1000
) {
	if (!clientIp) return true;

	const cacheKey = `${type}:${scope}:${clientIp}`;
	const now = Date.now();
	const lastAction = ipCache.get(cacheKey);

	if (lastAction && now - lastAction < cooldownMs) {
		return false;
	}

	if (ipCache.size >= MAX_CACHE_ENTRIES) {
		const firstKey = ipCache.keys().next().value;
		if (firstKey) ipCache.delete(firstKey);
	}

	ipCache.set(cacheKey, now);
	return true;
}

export function checkPasswordAttemptLimit(
	clientIp: string,
	pageId: string,
	maxAttempts: number = 10,
	windowMs: number = 15 * 60 * 1000
): boolean {
	if (!clientIp) return true;

	const key = `${pageId}:${clientIp}`;
	const now = Date.now();
	const entry = passwordAttempts.get(key);

	if (!entry || now > entry.resetAt) {
		if (passwordAttempts.size >= MAX_CACHE_ENTRIES) {
			const firstKey = passwordAttempts.keys().next().value;
			if (firstKey) passwordAttempts.delete(firstKey);
		}
		passwordAttempts.set(key, { count: 1, resetAt: now + windowMs });
		return true;
	}

	if (entry.count >= maxAttempts) {
		return false;
	}

	entry.count += 1;
	return true;
}

export function shouldRecordProfileView(clientIp: string, plinkkId: string, cooldownMs?: number) {
	return shouldTrackByIp(clientIp, 'view', plinkkId, cooldownMs);
}

export function shouldRecordLinkClick(clientIp: string, linkId: string, cooldownMs?: number) {
	return shouldTrackByIp(clientIp, 'click', linkId, cooldownMs);
}

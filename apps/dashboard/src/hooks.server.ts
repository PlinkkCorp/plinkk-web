import type { Handle } from '@sveltejs/kit';
import { recordMetric } from '@plinkk/prisma';
import { validateSession } from '$lib/server/auth';

export const handle: Handle = async ({ event, resolve }) => {
	const reqStart = performance.now();
	const routeKey = `${event.request.method} ${event.route?.id || event.url.pathname}`;

	try {
		const user = await validateSession(event);
		event.locals.user = user;

		// Protected routes (everything except auth)
		const authPrefixes = [
			'/login',
			'/connect',
			'/register',
			'/join',
			'/forgot-password',
			'/reset-password',
			'/auth/forgot-password',
			'/auth/reset-password',
			'/verify',
			'/totp'
		];
		const isAuthRoute = authPrefixes.some((prefix) => event.url.pathname.startsWith(prefix));

		if (!user && !isAuthRoute && event.url.pathname !== '/logout') {
			const returnTo = event.url.pathname + event.url.search;
			return Response.redirect(
				`${event.url.origin}/login?returnTo=${encodeURIComponent(returnTo)}`,
				302
			);
		}

		const response = await resolve(event);
		recordMetric(
			'route',
			routeKey,
			performance.now() - reqStart,
			response.status >= 500 ? `HTTP ${response.status}` : null
		);
		return response;
	} catch (err) {
		recordMetric(
			'route',
			routeKey,
			performance.now() - reqStart,
			err instanceof Error ? err.message : String(err)
		);
		throw err;
	}
};

import type { Handle } from '@sveltejs/kit';
import { recordMetric } from '@plinkk/prisma';

export const handle: Handle = async ({ event, resolve }) => {
	const reqStart = performance.now();
	const routeKey = `public:${event.request.method} ${event.route?.id || event.url.pathname}`;
	event.locals.user = null;

	try {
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

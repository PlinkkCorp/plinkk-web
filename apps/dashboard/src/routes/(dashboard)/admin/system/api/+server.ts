import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import os from 'node:os';
import { requireAdminApi } from '$lib/server/adminApi';

export const GET: RequestHandler = async ({ locals }) => {
	const auth = await requireAdminApi(locals, 'VIEW_SYSTEM_HEALTH');
	if (!auth.ok) return auth.response;

	const mem = process.memoryUsage();
	return json({
		uptime: process.uptime(),
		memory: {
			rss: mem.rss,
			heapTotal: mem.heapTotal,
			heapUsed: mem.heapUsed
		},
		os: {
			freemem: os.freemem(),
			totalmem: os.totalmem(),
			loadavg: os.loadavg()
		},
		nodeVersion: process.version
	});
};

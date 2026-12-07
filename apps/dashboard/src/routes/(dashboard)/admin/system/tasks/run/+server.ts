import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { execFile } from 'node:child_process';
import path from 'node:path';
import { requireAdminApi } from '$lib/server/adminApi';
import { logAdminAction } from '$lib/adminLogger';

const ALLOWED_SCRIPTS = new Set([
	'check-avatars.mjs',
	'delete_inactive_user.js',
	'check_public_endpoints.mjs',
	'check-bans.js'
]);

export const POST: RequestHandler = async ({ locals, request, getClientAddress }) => {
	const auth = await requireAdminApi(locals, 'RUN_SYSTEM_TASKS');
	if (!auth.ok) return auth.response;

	const body = (await request.json().catch(() => ({}))) as { script?: string };
	const script = body.script;
	if (!script || !ALLOWED_SCRIPTS.has(script)) {
		return json({ ok: false, error: 'invalid_script', stdout: '', stderr: '' }, { status: 400 });
	}

	await logAdminAction(auth.user.id, 'RUN_TASK', undefined, { script }, getClientAddress()).catch(
		() => {}
	);

	const scriptPath = path.resolve(process.cwd(), 'scripts', script);
	const result = await new Promise<{
		ok: boolean;
		stdout: string;
		stderr: string;
		error: string | null;
	}>((resolve) => {
		execFile('bun', [scriptPath], { timeout: 60_000 }, (error, stdout, stderr) => {
			resolve({
				ok: !error,
				stdout,
				stderr,
				error: error ? error.message : null
			});
		});
	});

	return json(result);
};

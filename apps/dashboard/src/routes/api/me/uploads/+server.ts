import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { readdir } from 'node:fs/promises';
import path from 'node:path';

export const GET: RequestHandler = async ({ locals }) => {
	if (!locals.user) return json({ error: 'Non authentifié' }, { status: 401 });

	const uploadDir = path.resolve(process.cwd(), 'static/uploads', locals.user.id);
	try {
		const files = await readdir(uploadDir);
		return json({
			uploads: files.map((name) => ({
				name,
				url: `/uploads/${locals.user!.id}/${name}`
			}))
		});
	} catch {
		return json({ uploads: [] });
	}
};

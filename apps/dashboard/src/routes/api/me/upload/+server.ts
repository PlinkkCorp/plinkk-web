import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';

export const POST: RequestHandler = async ({ locals, request }) => {
	if (!locals.user) return json({ error: 'Non authentifié' }, { status: 401 });

	const formData = await request.formData().catch(() => null);
	const file = formData?.get('file');
	if (!(file instanceof File)) {
		return json({ error: 'Fichier manquant' }, { status: 400 });
	}

	const ext = path.extname(file.name) || '.png';
	const filename = `${crypto.randomUUID()}${ext}`;
	const uploadDir = path.resolve(process.cwd(), 'static/uploads', locals.user.id);
	await mkdir(uploadDir, { recursive: true });
	const buffer = Buffer.from(await file.arrayBuffer());
	await writeFile(path.join(uploadDir, filename), buffer);

	return json({ url: `/uploads/${locals.user.id}/${filename}` });
};

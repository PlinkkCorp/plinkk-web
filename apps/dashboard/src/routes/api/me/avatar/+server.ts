import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { prisma } from '@plinkk/prisma';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';

export const POST: RequestHandler = async ({ locals, request }) => {
	if (!locals.user) return json({ error: 'Non authentifié' }, { status: 401 });

	const formData = await request.formData().catch(() => null);
	const file = formData?.get('avatar');
	if (!(file instanceof File)) {
		return json({ error: 'Fichier avatar manquant' }, { status: 400 });
	}

	const ext = path.extname(file.name) || '.png';
	const filename = `avatar-${crypto.randomUUID()}${ext}`;
	const uploadDir = path.resolve(process.cwd(), 'static/uploads', locals.user.id);
	await mkdir(uploadDir, { recursive: true });
	const buffer = Buffer.from(await file.arrayBuffer());
	await writeFile(path.join(uploadDir, filename), buffer);

	const avatarUrl = `/uploads/${locals.user.id}/${filename}`;
	await prisma.user.update({
		where: { id: locals.user.id },
		data: { image: avatarUrl }
	});

	return json({ success: true, avatar: avatarUrl });
};

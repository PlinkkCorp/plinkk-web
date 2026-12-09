import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { prisma } from '@plinkk/prisma';

export const POST: RequestHandler = async ({ locals, params, request }) => {
	if (!locals.user) return json({ error: 'Non authentifié' }, { status: 401 });

	const plinkk = await prisma.plinkk.findFirst({
		where: { id: params.id, userId: locals.user.id },
		select: { id: true, slug: true }
	});
	if (!plinkk) return json({ error: 'Plinkk introuvable' }, { status: 404 });

	const body = await request.json().catch(() => ({}));
	const fg = typeof body?.fgColor === 'string' ? body.fgColor : '#000000';
	const bg = typeof body?.bgColor === 'string' ? body.bgColor : '#ffffff';
	const size = typeof body?.size === 'number' ? body.size : 384;
	const targetUrl = typeof body?.targetUrl === 'string' && body.targetUrl ? body.targetUrl : `https://plinkk.fr/${plinkk.slug}`;

	const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 100 100"><rect width="100" height="100" fill="${bg}"/><rect x="10" y="10" width="25" height="25" fill="${fg}"/><rect x="65" y="10" width="25" height="25" fill="${fg}"/><rect x="10" y="65" width="25" height="25" fill="${fg}"/><rect x="42" y="42" width="16" height="16" fill="${fg}"/></svg>`;

	return new Response(svg, {
		status: 200,
		headers: {
			'Content-Type': 'image/svg+xml',
			'x-qr-target-url': targetUrl
		}
	});
};

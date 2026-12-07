import { redirect } from '@sveltejs/kit';
import type { RequestHandler } from './$types.js';
import { affiliateService } from '@plinkk/shared';
import { shouldTrackByIp } from '$lib/server/ipRateLimit';

export const GET: RequestHandler = async ({ params, getClientAddress }) => {
    const { slug } = params;

    if (slug && slug.length <= 100 && /^[a-zA-Z0-9_-]+$/.test(slug)) {
        if (shouldTrackByIp(getClientAddress(), 'affiliate_click', slug)) {
            await affiliateService.recordClick(slug).catch(() => null);
        }
    }

    redirect(302, '/');
};

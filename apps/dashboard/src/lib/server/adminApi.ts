import { json } from '@sveltejs/kit';
import { getUserPermissionKeys } from '$lib/permissions';

export async function requireAdminApi(
	locals: App.Locals,
	required?: string | string[]
): Promise<
	| { ok: true; user: NonNullable<App.Locals['user']>; permissions: Set<string> }
	| { ok: false; response: Response }
> {
	if (!locals.user) {
		return { ok: false, response: json({ error: 'Non authentifié' }, { status: 401 }) };
	}

	const permissions = await getUserPermissionKeys(locals.user.id);
	if (required) {
		const list = Array.isArray(required) ? required : [required];
		const hasOne = list.some((p) => permissions.has(p));
		if (!hasOne) {
			return {
				ok: false,
				response: json({ error: 'Accès refusé : permission insuffisante' }, { status: 403 })
			};
		}
	}

	return { ok: true, user: locals.user, permissions };
}

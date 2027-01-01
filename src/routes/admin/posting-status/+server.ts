import { json } from '@sveltejs/kit';
import { supabaseAdmin } from '#lib/server/supabase-admin';
import type { RequestHandler } from './$types';

/**
 * POST /admin/posting-status: kryss av eller fjern et punkt { week, key, done }
 *
 * Ligger under /admin med vilje. Cookien settes med `path: '/admin'`, så
 * nettleseren sender den aldri til /api/. Her kommer den med, og
 * `requiresAdminAuth` i hooks.server.ts svarer 403 før denne koden kjører
 * hvis den mangler. Lesingen ligger fortsatt åpent i /api/posting-status.
 */
export const POST: RequestHandler = async ({ request }) => {
	const body = await request.json().catch(() => null);
	const { week, key, done } = body ?? {};
	if (typeof week !== 'string' || typeof key !== 'string' || !week || !key) {
		return json({ ok: false }, { status: 400 });
	}

	const { error } = done
		? await supabaseAdmin
				.from('social_posting_status')
				.upsert({ week_start: week, task_key: key, done: true, updated_at: new Date().toISOString() })
		: await supabaseAdmin
				.from('social_posting_status')
				.delete()
				.eq('week_start', week)
				.eq('task_key', key);

	if (error) {
		console.error('[posting-status] lagring feilet:', error.message);
		return json({ ok: false }, { status: 500 });
	}
	return json({ ok: true });
};

import { json } from '@sveltejs/kit';
import { supabase } from '#lib/server/supabase';
import type { RequestHandler } from './$types';

/** GET /api/posting-status?week=2026-04-14 — returns { [taskKey]: true } */
export const GET: RequestHandler = async ({ url }) => {
	const week = url.searchParams.get('week');
	if (!week) return json({});

	const { data } = await supabase
		.from('social_posting_status')
		.select('task_key, done')
		.eq('week_start', week)
		.eq('done', true);

	const result: Record<string, boolean> = {};
	for (const row of data || []) result[row.task_key] = true;
	return json(result);
};

/*
 * Bare lesing. DELETE ble fjernet 2026-09-01 og POST 2027-01-01, fordi begge
 * lot hvem som helst endre avkryssingen uten innlogging. Skriving ligger i
 * /admin/posting-status, bak admin-innloggingen.
 */

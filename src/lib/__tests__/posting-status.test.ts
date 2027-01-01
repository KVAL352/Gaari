import { describe, it, expect, vi, beforeEach } from 'vitest';

/**
 * Avkryssingen i /r/week/ kunne endres av hvem som helst til 2027-01-01.
 * Skriving skal bare finnes under /admin, der hooks krever innlogging og der
 * nettleseren faktisk sender cookien (den har `path: '/admin'`).
 */
const kall: unknown[] = [];
let feil: { message: string } | null = null;

vi.mock('#lib/server/supabase-admin', () => ({
	supabaseAdmin: {
		from: (tabell: string) => ({
			upsert: async (rad: Record<string, unknown>) => {
				kall.push(['upsert', tabell, rad.week_start, rad.task_key, rad.done]);
				return { error: feil };
			},
			delete: () => ({
				eq: (_a: string, uke: string) => ({
					eq: async (_b: string, punkt: string) => {
						kall.push(['delete', tabell, uke, punkt]);
						return { error: feil };
					}
				})
			})
		})
	}
}));

import * as aapen from '../../routes/api/posting-status/+server';
import { POST } from '../../routes/admin/posting-status/+server';
import { requiresAdminAuth } from '../server/admin-auth';

const send = (body: string) =>
	// eslint-disable-next-line @typescript-eslint/no-explicit-any
	POST({ request: new Request('https://gaari.no/admin/posting-status', { method: 'POST', body }) } as any);

beforeEach(() => {
	kall.length = 0;
	feil = null;
});

describe('posting-status', () => {
	it('det åpne endepunktet kan bare leses', () => {
		expect(Object.keys(aapen)).toEqual(['GET']);
	});

	it('skriving krever admin-innlogging', () => {
		expect(requiresAdminAuth('/admin/posting-status', 'POST')).toBe(true);
	});

	it('krysser av', async () => {
		const res = await send(JSON.stringify({ week: '2026-04-13', key: 'a', done: true }));
		expect(res.status).toBe(200);
		expect(kall).toEqual([['upsert', 'social_posting_status', '2026-04-13', 'a', true]]);
	});

	it('fjerner bare det ene punktet', async () => {
		await send(JSON.stringify({ week: '2026-04-13', key: 'a', done: false }));
		expect(kall).toEqual([['delete', 'social_posting_status', '2026-04-13', 'a']]);
	});

	it.each(['{}', 'ikke json', 'null', '{"week":"2026-04-13"}', '{"week":{},"key":"a"}'])(
		'avviser %s uten å røre basen',
		async (body) => {
			expect((await send(body)).status).toBe(400);
			expect(kall).toEqual([]);
		}
	);

	it('sier fra når basen feiler, så siden kan ta haken tilbake', async () => {
		feil = { message: 'nede' };
		const logg = vi.spyOn(console, 'error').mockImplementation(() => {});
		expect((await send(JSON.stringify({ week: 'u', key: 'a', done: true }))).status).toBe(500);
		logg.mockRestore();
	});
});

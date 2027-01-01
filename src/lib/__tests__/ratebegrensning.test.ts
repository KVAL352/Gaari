import { describe, it, expect } from 'vitest';

import { getRateLimitTier } from '../../hooks.server';

/**
 * Ratebegrensningen dekket bare POST. Sikkerhetsrevisjonen 1. september fant
 * et endepunkt der DELETE slettet data uten innlogging, og at DELETE aldri
 * traff POST-regelen. Endepunktet er fjernet, regelen staar.
 *
 * Testen fester begge retninger. En for bred regel er like ille: treffer den
 * vanlige GET-er, blir sida ubrukelig etter tre sidelast, og den feilen ville
 * vaert synlig for alle.
 */
describe('getRateLimitTier', () => {
	describe('teller muterende kall mot API-kvoten', () => {
		const skalTelles: [string, string][] = [
			['/api/csp-report', 'DELETE'],
			['/api/csp-report', 'POST'],
			['/api/remind', 'POST'],
			['/api/newsletter', 'POST'],
			['/api/notify-submission', 'POST'],
		];

		for (const [sti, metode] of skalTelles) {
			it(`${metode} ${sti}`, () => {
				expect(getRateLimitTier(sti, metode)).toBe('api');
			});
		}

		it('godtar metoden i smaa bokstaver', () => {
			expect(getRateLimitTier('/api/csp-report', 'delete')).toBe('api');
		});
	});

	describe('lar lesing og vanlige sider vaere i fred', () => {
		const skalIkkeTelles: [string, string][] = [
			// Lesing skal aldri begrenses. Gjoer den det, blir sida ubrukelig.
			['/api/csp-report', 'GET'],
			['/api/health', 'GET'],
			['/no', 'GET'],
			['/no/gratis', 'GET'],
			['/en', 'GET'],
			['/api/events.ics', 'GET'],
			// Ikke et av de navngitte endepunktene.
			['/api/noe-annet', 'POST'],
		];

		for (const [sti, metode] of skalIkkeTelles) {
			it(`${metode} ${sti}`, () => {
				expect(getRateLimitTier(sti, metode)).toBeNull();
			});
		}
	});

	describe('skjemanivaaet staar uroert', () => {
		it('skjemasider har sitt eget nivaa, ogsaa paa GET', () => {
			expect(getRateLimitTier('/no/submit', 'GET')).toBe('form');
			expect(getRateLimitTier('/en/datainnsamling', 'GET')).toBe('form');
		});
	});
});

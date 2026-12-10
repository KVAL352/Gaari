import { describe, it, expect } from 'vitest';
import { vurderDependabotPrer, GAMMEL_ETTER_DAGER, type DependabotPr } from '../dependabot-status.js';

const naa = new Date('2026-12-10T08:00:00Z');

function pr(overstyr: Partial<DependabotPr> = {}): DependabotPr {
	return {
		number: 76,
		title: 'build(deps-dev): bump vite from 6.4.3 to 6.4.5',
		html_url: 'https://github.com/KVAL352/Gaari/pull/76',
		created_at: '2026-10-21T12:58:31Z',
		user: { login: 'dependabot[bot]' },
		...overstyr
	};
}

describe('vurderDependabotPrer', () => {
	it('er grønn når ingen PR-er står åpne', () => {
		const s = vurderDependabotPrer([], naa);
		expect(s.ok).toBe(true);
		expect(s.prer).toEqual([]);
	});

	// Dette er tilstanden som lå usett fra september til desember.
	it('er rød når en Dependabot-PR står åpen', () => {
		const s = vurderDependabotPrer([pr()], naa);
		expect(s.ok).toBe(false);
		expect(s.prer).toHaveLength(1);
		expect(s.prer[0]).toMatchObject({ nummer: 76, alderDager: 49, gammel: true });
	});

	it('teller ikke PR-er fra andre enn Dependabot', () => {
		const s = vurderDependabotPrer([pr({ user: { login: 'KVAL352' } }), pr({ user: null })], naa);
		expect(s.ok).toBe(true);
		expect(s.prer).toEqual([]);
	});

	it('merker en PR som gammel først etter grensen', () => {
		const dag = 86_400_000;
		const under = new Date(naa.getTime() - (GAMMEL_ETTER_DAGER - 1) * dag - 1000).toISOString();
		const paa = new Date(naa.getTime() - GAMMEL_ETTER_DAGER * dag).toISOString();
		const s = vurderDependabotPrer([pr({ number: 1, created_at: under }), pr({ number: 2, created_at: paa })], naa);
		expect(s.prer.find(p => p.nummer === 1)?.gammel).toBe(false);
		expect(s.prer.find(p => p.nummer === 2)?.gammel).toBe(true);
	});

	it('viser den eldste først', () => {
		const s = vurderDependabotPrer([
			pr({ number: 76, created_at: '2026-10-21T12:58:31Z' }),
			pr({ number: 65, created_at: '2026-09-02T01:02:08Z' })
		], naa);
		expect(s.prer.map(p => p.nummer)).toEqual([65, 76]);
	});
});

import { describe, it, expect } from 'vitest';
import { robotLogglinje, MISTENKT_SKJERM } from '../server/robotmaling';

const treff = (payload: Record<string, unknown>) => JSON.stringify({ type: 'event', payload });
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/130.0 Safari/537.36';

describe('robotLogglinje', () => {
	it('logger treff med mistenkt skjermformat', () => {
		const l = robotLogglinje(
			treff({ screen: MISTENKT_SKJERM, language: 'en-US', url: '/no/', referrer: '' }),
			UA,
			'US'
		);
		expect(l).toEqual({
			skjerm: '1280x1200',
			userAgent: UA,
			sprak: 'en-US',
			land: 'US',
			utenReferrer: true,
			sti: '/no/'
		});
	});

	it('logger ikke vanlige skjermer', () => {
		for (const screen of ['390x844', '1920x1080', '1280x1201', '1280x120', '']) {
			expect(robotLogglinje(treff({ screen }), UA, 'NO')).toBeNull();
		}
	});

	it('kaster aldri paa ugyldig kropp', () => {
		for (const body of ['', 'ikke json', 'null', '[]', '{"payload":null}', '{"payload":"x"}', '{}']) {
			expect(robotLogglinje(body, UA, null)).toBeNull();
		}
	});

	it('kaster sporingsparametre og hash fra stien', () => {
		const l = robotLogglinje(
			treff({ screen: MISTENKT_SKJERM, url: '/no/konserter?utm_source=x&e=a@b.no#del' }),
			UA,
			null
		);
		expect(l?.sti).toBe('/no/konserter');
	});

	it('regner referrer som tilstede bare naar den har innhold', () => {
		const med = robotLogglinje(
			treff({ screen: MISTENKT_SKJERM, referrer: 'https://www.google.com/' }),
			UA,
			null
		);
		expect(med?.utenReferrer).toBe(false);
		const uten = robotLogglinje(treff({ screen: MISTENKT_SKJERM }), UA, null);
		expect(uten?.utenReferrer).toBe(true);
	});

	it('lagrer aldri full referrer eller IP', () => {
		const l = robotLogglinje(
			treff({ screen: MISTENKT_SKJERM, referrer: 'https://example.com/hemmelig?id=1', ip: '1.2.3.4' }),
			UA,
			null
		);
		expect(JSON.stringify(l)).not.toContain('example.com');
		expect(JSON.stringify(l)).not.toContain('1.2.3.4');
	});

	it('kutter lange verdier', () => {
		const l = robotLogglinje(
			treff({ screen: MISTENKT_SKJERM, language: 'x'.repeat(500), url: '/' + 'a'.repeat(900) }),
			'u'.repeat(900),
			null
		);
		expect(l?.userAgent?.length).toBe(300);
		expect(l?.sprak?.length).toBe(20);
		expect(l?.sti?.length).toBe(200);
	});
});

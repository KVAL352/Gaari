import { describe, it, expect } from 'vitest';
import { parseList, parseNvlbDate, parseNvlbPrice } from '../nvlb.js';

// Utsnitt av nvlb.no/arrangementer.php slik siden så ut 2026-12-09.
const KORT = (eyebrow: string, tittel: string, pris: string, id: string, img = '/uploads/arrangementer/a.jpg') =>
	`<article class="event-card"><img src="${img}" alt=""><div><p class="eyebrow">${eyebrow}</p><h2>${tittel}</h2><p>tekst</p><p><strong>10</strong> PC-plasser · <strong>${pris}</strong></p><a class="button" href="/arrangement.php?id=${id}">Se arrangement</a></div></article>`;

describe('nvlb', () => {
	it('leser dato med klokkeslett i vintertid', () => {
		expect(parseNvlbDate('10. desember 2026 kl. 10:00')).toBe('2026-12-10T09:00:00.000Z');
	});
	it('bruker sommertid i juni', () => {
		expect(parseNvlbDate('12. juni 2026 kl. 17:00')).toBe('2026-06-12T15:00:00.000Z');
	});
	it('avviser tekst uten dato og ukjent måned', () => {
		expect(parseNvlbDate('Tirsdag')).toBeNull();
		expect(parseNvlbDate('10. blabla 2026')).toBeNull();
	});
	it('leser pris', () => {
		expect(parseNvlbPrice('10 PC-plasser Gratis')).toBe('Gratis');
		expect(parseNvlbPrice('24 PC-plasser 50 kr')).toBe('50 kr');
	});
	it('parser kortene og hopper over rader uten dato', () => {
		const html =
			KORT('10. desember 2026 kl. 10:00', 'KaffeGaming 18+', 'Gratis', '56') +
			KORT('12. desember 2026 kl. 17:00', 'Warzone Night', '50 kr', '54') +
			KORT('snart', 'Uten dato', 'Gratis', '99');
		const r = parseList(html);
		expect(r.map((c) => c.id)).toEqual(['56', '54']);
		expect(r[1].price).toBe('50 kr');
		expect(r[0].imageUrl).toBe('https://nvlb.no/uploads/arrangementer/a.jpg');
	});
	it('lenker aldri til påmeldingssidene', () => {
		const r = parseList(KORT('10. desember 2026 kl. 10:00', 'X', 'Gratis', '1'));
		expect(r.every((c) => !/paamelding|reserver-pc/.test(c.id))).toBe(true);
	});
});

describe('nvlb aldersgrense', () => {
	it('tar 18+ fra kortteksten selv når tittelen mangler det', () => {
		const html = KORT('12. desember 2026 kl. 17:00', 'Warzone Night', '50 kr', '54').replace('<p>tekst</p>', '<p>Warzone Night 18+ 12. December</p>');
		expect(parseList(html)[0].adult).toBe(true);
	});
	it('markerer ikke vanlige arrangementer som 18+', () => {
		expect(parseList(KORT('12. desember 2026 kl. 17:00', 'Brettspill', 'Gratis', '7'))[0].adult).toBe(false);
	});
});

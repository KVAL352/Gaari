import { describe, it, expect } from 'vitest';
import { isOpenToAll } from '../bergenfellesverksted.js';
import { isImageAllowed, isPromoApproved } from '../../lib/utils.js';

describe('isOpenToAll', () => {
	it.each([
		['Introduksjon til tredreiing', ['frivilligsentral', 'kurs', 'tredreiing'], true],
		['Sykkelfiksekveld på SykkelLab', ['frivilligsentral', 'sykkellab'], true],
		['Introduksjon til treverkstedet', ['introduction-to-wood-workshop'], false],
		['Kreativ Ungdomsklubb', [], false],
		['Onboarding for nye medlemmer', ['frivilligsentral', 'new-member-introduction'], false],
		['Advanced Woodshop Tools – Members Only', ['frivilligsentral', 'kurs'], false]
	])('%s %j gir %s', (title, slugs, forventet) => {
		expect(isOpenToAll(title, slugs)).toBe(forventet);
	});
});

describe('bildesamtykket', () => {
	const url = 'https://www.bergenfellesverksted.no/event/introduksjon-til-tredreiing-2027-01-10/';
	it('tillater visning på gaari.no', () => {
		expect(isImageAllowed('bergenfellesverksted', url, 'Introduksjon til tredreiing', 'Bergen Fellesverksted')).toBe(true);
	});
	it('gjelder ikke sosiale medier', () => {
		expect(isPromoApproved('bergenfellesverksted')).toBe(false);
	});
});

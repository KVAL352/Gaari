import { describe, it, expect } from 'vitest';
import { loddefjordBildeUrler } from '../loddefjord-bilde.js';

const STI = '/irisimage/330480/330480.jpg?maxheight=720';
const KALENDER = `https://hvaskjeriloddefjord.no${STI}`;
const SENTRAL = `https://lyderhorn.frivilligsentral.no${STI}`;

describe('loddefjordBildeUrler', () => {
	it('prøver arrangørens domene først, kalenderen etterpå', () => {
		for (const url of [
			'https://lyderhorn.frivilligsentral.no',
			'https://lyderhorn.frivilligsentral.no/',
			' https://lyderhorn.frivilligsentral.no/aktiviteter?x=1 ',
		]) {
			expect(loddefjordBildeUrler({ imageId: 330480, url })).toEqual([SENTRAL, KALENDER]);
		}
	});

	it('hot-linker aldri fra andre verter', () => {
		for (const url of [
			undefined,
			'',
			'ikke en adresse',
			'https://www.rodekors.no/tilbudene',
			'https://ondfrivilligsentral.no',
			'https://frivilligsentral.no.example.com',
			'http://lyderhorn.frivilligsentral.no',
		]) {
			expect(loddefjordBildeUrler({ imageId: 330480, url }), String(url)).toEqual([KALENDER]);
		}
	});

	it('legger utsnittet på alle adressene', () => {
		const urler = loddefjordBildeUrler({
			imageId: '330480',
			imageMeta: 'cropleft=0&croptop=8',
			url: 'https://lyderhorn.frivilligsentral.no',
		});
		expect(urler).toEqual([`${SENTRAL}&cropleft=0&croptop=8`, `${KALENDER}&cropleft=0&croptop=8`]);
	});

	it('gir ingen adresse uten bilde-ID', () => {
		for (const imageId of [null, 0, '']) {
			expect(loddefjordBildeUrler({ imageId })).toEqual([]);
		}
	});
});

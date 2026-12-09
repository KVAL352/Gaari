import { describe, it, expect } from 'vitest';
import { tryggBildetype } from '../og/og-image';

describe('tryggBildetype (dørvakt for Content-Type i delingsbildet)', () => {
	it('slipper gjennom de fire bildetypene', () => {
		for (const t of ['image/jpeg', 'image/png', 'image/webp', 'image/gif']) {
			expect(tryggBildetype(t)).toBe(t);
		}
	});

	it('godtar parametre og store bokstaver i et ekte hode', () => {
		expect(tryggBildetype('image/PNG; charset=binary')).toBe('image/png');
	});

	it('gjør SVG-kode i hodet om til image/jpeg', () => {
		expect(tryggBildetype('image/png"/><rect width="999" fill="red"/><x y="')).toBe('image/jpeg');
	});

	it('gjør ukjente og manglende typer om til image/jpeg', () => {
		expect(tryggBildetype('image/svg+xml')).toBe('image/jpeg');
		expect(tryggBildetype('text/html')).toBe('image/jpeg');
		expect(tryggBildetype(null)).toBe('image/jpeg');
	});
});

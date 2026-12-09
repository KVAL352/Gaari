import { describe, it, expect } from 'vitest';
import sharp from 'sharp';
import satori from 'satori';
import { readFileSync } from 'node:fs';
import { bildeForSatori } from '../og/og-image';

const rodt = sharp({
	create: { width: 40, height: 20, channels: 3, background: { r: 255, g: 0, b: 0 } }
});

describe('bildeForSatori (arrangørens bilde inn i delingsbildet)', () => {
	it('lar JPEG og PNG stå urørt', async () => {
		const jpeg = await rodt.clone().jpeg().toBuffer();
		const png = await rodt.clone().png().toBuffer();
		expect(await bildeForSatori(jpeg)).toEqual({ type: 'image/jpeg', data: jpeg });
		expect(await bildeForSatori(png)).toEqual({ type: 'image/png', data: png });
	});

	it('gjør WebP og GIF om til JPEG', async () => {
		for (const kilde of [await rodt.clone().webp().toBuffer(), await rodt.clone().gif().toBuffer()]) {
			const { type, data } = await bildeForSatori(kilde);
			expect(type).toBe('image/jpeg');
			expect((await sharp(data).metadata()).format).toBe('jpeg');
		}
	});

	it('kaster på bytes som ikke er et bilde, så kalleren faller tilbake', async () => {
		await expect(bildeForSatori(Buffer.from('<svg onload="x"/>"/><rect'))).rejects.toThrow();
	});

	it('satori tegner det som kommer ut av en WebP (og krasjer på rå WebP)', async () => {
		const webp = await rodt.clone().webp().toBuffer();
		const font = readFileSync('static/fonts/Inter-Regular.ttf');
		const tegn = (src: string) =>
			satori(
				{
					type: 'div',
					props: {
						style: { display: 'flex', width: 40, height: 20 },
						children: [{ type: 'img', props: { src, style: { width: 40, height: 20 } } }]
					}
				},
				{ width: 40, height: 20, fonts: [{ name: 'f', data: font, weight: 400, style: 'normal' }] }
			);
		await expect(tegn(`data:image/webp;base64,${webp.toString('base64')}`)).rejects.toThrow();
		const { type, data } = await bildeForSatori(webp);
		await expect(tegn(`data:${type};base64,${data.toString('base64')}`)).resolves.toContain('<image');
	});
});

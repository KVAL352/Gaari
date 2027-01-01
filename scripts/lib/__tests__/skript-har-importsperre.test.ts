import { describe, it, expect } from 'vitest';
import fs from 'fs';
import path from 'path';
import { kjoererVedImport } from '../importsperre.js';

/**
 * Et skript skal ikke gjøre noe bare fordi noen importerer det.
 *
 * FEILEN DENNE TESTEN FINNES FOR
 *
 * 10. desember 2026 ble det talt 43 skript som kjørte main() ved import. Tar
 * en test eller et annet skript inn én hjelpefunksjon derfra, kjører hele
 * skriptet, med skrivetilgang til basen. Sju av dem hadde ikke engang en
 * main(), de skrev rett fra toppnivået.
 *
 * Testen leser toppnivået i hvert skript med TypeScript-parseren. Der er bare
 * erklæringer, dotenv.config() og rene avbrudd (`if (!x) { ...; process.exit(1) }`)
 * lov. Alt annet skal ligge bak SPERRE.
 *
 * BEGRENSNING: et kall gjemt i en erklæring uten await, `const x = main()`,
 * fanges ikke. Det samme gjelder generelt arbeid i moduler som importeres.
 */

const rot = path.resolve(__dirname, '..', '..');
const MAPPER = ['.', 'social'];

const skript = MAPPER.flatMap((m) =>
	fs
		.readdirSync(path.join(rot, m))
		.filter((f) => f.endsWith('.ts') && !f.endsWith('.d.ts'))
		.map((f) => path.join(m, f))
);

describe('skript kjører ikke ved import', () => {
	it('finner skriptene', () => {
		// Null filer ville gitt null tester og sett ut som suksess.
		expect(skript.length).toBeGreaterThan(40);
	});

	it.each(skript)('%s', (f) => {
		expect(kjoererVedImport(fs.readFileSync(path.join(rot, f), 'utf8'))).toEqual([]);
	});
});

describe('kjoererVedImport', () => {
	const sperre = 'process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)';

	it.each([
		['bart main()', 'main();'],
		['main med catch', 'main().catch(console.error);'],
		['await på toppnivå', 'const rader = await hent();'],
		['løkke', 'for (const e of rader) { rett(e); }'],
		['switch', "switch (cmd) { case 'a': kjor(); }"],
		['omvendt sperre', `if (!(${sperre})) { main(); }`],
		['sperre med else', `if (${sperre}) { main(); } else { main(); }`],
		['avbrudd som også skriver', 'if (!x) { slett(); process.exit(1); }']
	])('fanger %s', (_navn, kilde) => {
		expect(kjoererVedImport(kilde)).toHaveLength(1);
	});

	it.each([
		['sperret main', `if (${sperre}) { main().catch(console.error); }`],
		['dotenv', "dotenv.config({ path: '.env' });"],
		['rent avbrudd', "if (!navn) { console.error('Mangler navn'); process.exit(1); }"],
		['erklæringer', 'const a = lag(); function f() { g(); } export async function h() { await g(); }']
	])('lar %s være i fred', (_navn, kilde) => {
		expect(kjoererVedImport(kilde)).toEqual([]);
	});
});

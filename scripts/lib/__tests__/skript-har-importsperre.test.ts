import { describe, it, expect } from 'vitest';
import fs from 'fs';
import path from 'path';
import ts from 'typescript';

/**
 * Et skript skal ikke gjøre noe bare fordi noen importerer det.
 *
 * FEILEN DENNE TESTEN FINNES FOR
 *
 * 10. desember 2026 ble det talt 43 skript som kjørte main() ved import. Tar
 * en test eller et annet skript inn én hjelpefunksjon derfra, kjører hele
 * skriptet, med skrivetilgang til basen. Tre av dem hadde ikke engang en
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

const SPERRE =
	/^(process\.argv\[1\] && (path\.)?resolve\(process\.argv\[1\]\)|process\.argv\[1\]) === fileURLToPath\(import\.meta\.url\)$/;

function harAwait(node: ts.Node): boolean {
	let funnet = false;
	const gaa = (n: ts.Node) => {
		if (ts.isFunctionLike(n)) return;
		if (ts.isAwaitExpression(n)) funnet = true;
		ts.forEachChild(n, gaa);
	};
	gaa(node);
	return funnet;
}

/** `if (!x) { console.error(...); process.exit(1); }` stopper, den skriver ikke. */
function erRentAvbrudd(node: ts.IfStatement): boolean {
	if (node.elseStatement || harAwait(node) || !ts.isBlock(node.thenStatement)) return false;
	const linjer = node.thenStatement.statements.map((s) => s.getText());
	return (
		/^process\.exit\(1\);?$/.test(linjer.at(-1) ?? '') &&
		linjer.slice(0, -1).every((l) => /^console\.(error|log)\(/.test(l))
	);
}

/** Setningene som ville kjørt ved import, som «linje: tekst». */
export function kjoererVedImport(kilde: string): string[] {
	const fil = ts.createSourceFile('skript.ts', kilde, ts.ScriptTarget.Latest, true);
	return fil.statements
		.filter((n) => {
			if (ts.isVariableStatement(n)) return harAwait(n);
			if (ts.isExpressionStatement(n)) return !/^dotenv\.config\(/.test(n.getText());
			if (ts.isIfStatement(n)) {
				const bakSperre = SPERRE.test(n.expression.getText()) && !n.elseStatement;
				return !bakSperre && !erRentAvbrudd(n);
			}
			return ts.isIterationStatement(n, false) || ts.isSwitchStatement(n) || ts.isTryStatement(n) || ts.isBlock(n);
		})
		.map((n) => {
			const linje = fil.getLineAndCharacterOfPosition(n.getStart()).line + 1;
			return `${linje}: ${n.getText().replace(/\s+/g, ' ').slice(0, 80)}`;
		});
}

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

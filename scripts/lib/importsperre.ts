import ts from 'typescript';

/**
 * Hva i et skript ville kjørt bare fordi noen importerer det?
 *
 * Brukes av skript-har-importsperre.test.ts og av sikkerhetssjekk.ts.
 */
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

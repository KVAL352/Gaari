/**
 * Kvartalssjekken: det som kan sjekkes av en maskin. Skriver OK eller SE PÅ.
 *
 *   cd scripts && npx tsx sikkerhetssjekk.ts
 *
 * Skriptet bare leser. Det bruker innloggingen gh og supabase alt har, og leser
 * ingen nøkler. Resten av sjekken står i docs/sikkerhet/kvartalssjekk.md.
 *
 * En sjekk som ikke lar seg kjøre blir SE PÅ, aldri OK.
 */
import { execFileSync, execSync } from 'child_process';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { vurderDependabotPrer, type DependabotPr } from './lib/dependabot-status.js';
import { kjoererVedImport } from './lib/importsperre.js';
import { manglerPermissions, ufestedeActions } from './lib/workflow-sjekk.js';

const ROT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const REPO = 'KVAL352/Gaari';

interface Funn {
	ok: boolean;
	tekst: string;
}

const STORT = 32 * 1024 * 1024;

function gh(sti: string, ...valg: string[]): string {
	return execFileSync('gh', ['api', `repos/${REPO}${sti}`, ...valg], {
		encoding: 'utf8',
		maxBuffer: STORT,
		stdio: ['ignore', 'pipe', 'pipe']
	});
}

const ghJson = (sti: string) => JSON.parse(gh(sti));

/** Kommandoer her er faste strenger. npm audit og CLI-en gir exit 1 ved funn, så stdout leses uansett. */
function kjoer(kommando: string, cwd: string): string {
	try {
		return execSync(kommando, { cwd, encoding: 'utf8', maxBuffer: STORT, timeout: 120_000, stdio: ['ignore', 'pipe', 'pipe'] });
	} catch (e) {
		const ut = (e as { stdout?: string }).stdout;
		if (ut?.includes('{')) return ut;
		throw e;
	}
}

function tell(navn: string[]): string {
	const antall = new Map<string, number>();
	for (const n of navn) antall.set(n, (antall.get(n) ?? 0) + 1);
	return [...antall].map(([n, a]) => `${a} ${n}`).join(', ');
}

function githubInnstillinger(): Funn[] {
	const repo = ghJson('');
	const paa = (felt: string) => repo.security_and_analysis?.[felt]?.status === 'enabled';
	const regler = ghJson('/rules/branches/master') as {
		type: string;
		parameters?: { required_status_checks?: { context: string }[] };
	}[];
	const kreverCheck = regler.some(
		(r) => r.type === 'required_status_checks' && r.parameters?.required_status_checks?.some((s) => s.context === 'check')
	);
	const innstilling = (ok: boolean | undefined, tekst: string): Funn => ({ ok: ok === true, tekst });

	return [
		innstilling(paa('secret_scanning'), 'Hemmelighetsskanning'),
		innstilling(paa('secret_scanning_push_protection'), 'Push-sperre for hemmeligheter'),
		innstilling(kreverCheck, 'Ruleset på master krever «check»'),
		innstilling(repo.allow_auto_merge, 'Auto-merge tillatt'),
		innstilling(ghJson('/actions/permissions').sha_pinning_required, 'GitHub krever actions festet til SHA'),
		innstilling(ghJson('/actions/permissions/workflow').default_workflow_permissions === 'read', 'Standardtoken er bare lesing'),
		innstilling(ghJson('/code-scanning/default-setup').state === 'configured', 'CodeQL slått på')
	];
}

function dependabotVarsler(): Funn[] {
	const linjer = gh(
		'/dependabot/alerts?state=open&per_page=100',
		'--paginate',
		'--jq',
		'.[] | .security_advisory.severity + " i " + .dependency.manifest_path'
	)
		.split('\n')
		.filter(Boolean)
		.sort();
	return [{ ok: linjer.length === 0, tekst: `Dependabot-varsler: ${linjer.length ? `${linjer.length} åpne (${tell(linjer)})` : 'ingen'}` }];
}

function dependabotPrer(): Funn[] {
	const { prer } = vurderDependabotPrer(ghJson('/pulls?state=open&per_page=100') as DependabotPr[], new Date());
	const gamle = prer.filter((p) => p.gammel);
	return [
		{
			ok: gamle.length === 0,
			tekst: `Dependabot-PR-er eldre enn 7 dager: ${gamle.map((p) => `#${p.nummer} (${p.alderDager} d)`).join(', ') || 'ingen'}`
		}
	];
}

function workflows(): Funn[] {
	const mappe = path.join(ROT, '.github', 'workflows');
	const filer = fs.readdirSync(mappe).filter((f) => /\.ya?ml$/.test(f));
	if (filer.length === 0) throw new Error('fant ingen workflows');
	const les = (f: string) => fs.readFileSync(path.join(mappe, f), 'utf8');
	const uten = filer.filter((f) => manglerPermissions(les(f)));
	const ufestet = filer.flatMap((f) => ufestedeActions(les(f)).map((a) => `${f}: ${a}`));
	return [
		{ ok: uten.length === 0, tekst: `Workflows uten permissions: ${uten.join(', ') || `ingen av ${filer.length}`}` },
		{ ok: ufestet.length === 0, tekst: `Actions uten SHA: ${ufestet.join(', ') || 'ingen'}` }
	];
}

function importsperre(): Funn[] {
	const skript = ['scripts', 'scripts/social'].flatMap((m) =>
		fs
			.readdirSync(path.join(ROT, m))
			.filter((f) => f.endsWith('.ts') && !f.endsWith('.d.ts'))
			.map((f) => `${m}/${f}`)
	);
	if (skript.length === 0) throw new Error('fant ingen skript');
	const uten = skript.filter((f) => kjoererVedImport(fs.readFileSync(path.join(ROT, f), 'utf8')).length > 0);
	return [{ ok: uten.length === 0, tekst: `Skript uten importsperre: ${uten.join(', ') || `ingen av ${skript.length}`}` }];
}

function npmAudit(mappe: string, navn: string): Funn[] {
	const alle = JSON.parse(kjoer('npm audit --omit=dev --json', path.join(ROT, mappe))).metadata?.vulnerabilities;
	if (!alle) throw new Error('npm audit ga ingen telling');
	const funn = (['critical', 'high', 'moderate', 'low'] as const).filter((n) => alle[n] > 0).map((n) => `${alle[n]} ${n}`);
	return [{ ok: funn.length === 0, tekst: `npm audit ${navn} (uten dev): ${funn.join(', ') || 'ingen'}` }];
}

function supabaseAdvisor(): Funn[] {
	const ut = kjoer('npx --no-install supabase db advisors --remote --type security --level warn --output-format json', ROT);
	const svar = JSON.parse(ut.slice(ut.indexOf('{')));
	if (!Array.isArray(svar.results)) throw new Error('uventet svar fra supabase');
	const navn = (svar.results as { level: string; name: string }[]).map((r) => `${r.level} ${r.name}`).sort();
	return [{ ok: navn.length === 0, tekst: `Supabase Security Advisor: ${navn.length ? tell(navn) : 'ingen funn'}` }];
}

const SJEKKER: [string, () => Funn[]][] = [
	['GitHub-innstillinger', githubInnstillinger],
	['Dependabot-varsler', dependabotVarsler],
	['Dependabot-PR-er', dependabotPrer],
	['Workflows', workflows],
	['Importsperre', importsperre],
	['npm audit rot', () => npmAudit('.', 'rot')],
	['npm audit scripts', () => npmAudit('scripts', 'scripts/')],
	['Supabase Security Advisor (ellers: https://supabase.com/dashboard/project/_/advisors/security)', supabaseAdvisor]
];

function main() {
	let seePaa = 0;
	for (const [navn, sjekk] of SJEKKER) {
		let funn: Funn[];
		try {
			funn = sjekk();
		} catch (e) {
			funn = [{ ok: false, tekst: `${navn}: kunne ikke sjekkes (${(e as Error).message.split('\n')[0]})` }];
		}
		for (const f of funn) {
			if (!f.ok) seePaa++;
			console.log(`${f.ok ? 'OK    ' : 'SE PÅ '} ${f.tekst}`);
		}
	}
	console.log(`\n${seePaa} å se på. Manuell del: docs/sikkerhet/kvartalssjekk.md`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
	main();
}

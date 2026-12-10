/**
 * Hvilke Dependabot-PR-er venter på meg?
 *
 * Før 10. desember 2026 skulle `dependabot-notify.yml` sende en epost for hver
 * ny PR. Den sendte trolig aldri noe: kjøringer som Dependabot starter får bare
 * Dependabot-hemmeligheter, repoet har ingen, så Resend-nøkkelen var tom og
 * `curl -s` lot 401-svaret passere som grønt. Da varselet ble flyttet hit, sto
 * fem PR-er åpne, fire av dem siden september.
 *
 * Digesten har alt `GITHUB_TOKEN` og trenger ikke gi noen hemmelighet til
 * kjøringer som installerer pakken som oppdateres.
 */

export interface DependabotPr {
	number: number;
	title: string;
	html_url: string;
	created_at: string;
	user: { login: string } | null;
}

export interface VentendePr {
	nummer: number;
	tittel: string;
	url: string;
	alderDager: number;
	gammel: boolean;
}

export interface DependabotStatus {
	ok: boolean;
	prer: VentendePr[];
	feil?: string;
}

// Samme grense som kvartalssjekken skal bruke. En patch slås sammen av seg selv
// innen timer; det som har ligget en uke, venter på et valg fra meg.
export const GAMMEL_ETTER_DAGER = 7;

const DEPENDABOT = 'dependabot[bot]';

export function vurderDependabotPrer(prer: DependabotPr[], naa: Date): DependabotStatus {
	const ventende = prer
		.filter(p => p.user?.login === DEPENDABOT)
		.map(p => {
			const alderDager = Math.floor((naa.getTime() - new Date(p.created_at).getTime()) / 86_400_000);
			return {
				nummer: p.number,
				tittel: p.title,
				url: p.html_url,
				alderDager,
				gammel: alderDager >= GAMMEL_ETTER_DAGER
			};
		})
		.sort((a, b) => b.alderDager - a.alderDager);

	return { ok: ventende.length === 0, prer: ventende };
}

export async function hentApnePrer(): Promise<DependabotPr[]> {
	const repo = process.env.GITHUB_REPOSITORY ?? 'KVAL352/Gaari';
	const headers: Record<string, string> = { Accept: 'application/vnd.github+json' };
	if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;

	const res = await fetch(`https://api.github.com/repos/${repo}/pulls?state=open&per_page=100`, { headers });
	if (!res.ok) throw new Error(`GitHub svarte ${res.status}`);
	return await res.json() as DependabotPr[];
}

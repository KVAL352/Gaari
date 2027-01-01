// Bildeadresser for hvaskjeriloddefjord.no.
//
// Kalenderen deres bygger adressen som `url + /irisimage/<id>/<id>.jpg`. Når et
// arrangement har en `url` hos en frivilligsentral, er bildet lastet opp der, og
// hvaskjeriloddefjord.no svarer 404. Skraperen brukte alltid kalenderdomenet, så
// 104 av 110 kommende rader sto uten bilde (målt 1. januar 2027).
//
// `url` er fritekst fra kilden. Bare frivilligsentral.no godtas, så vi aldri
// hot-linker fra et vilkårlig nettsted som står i feltet.

const KALENDER = 'https://hvaskjeriloddefjord.no';
const BILDEVERT = /(^|\.)frivilligsentral\.no$/;

function arrangorVert(url: string | null | undefined): string | undefined {
	try {
		const u = new URL((url ?? '').trim());
		return u.protocol === 'https:' && BILDEVERT.test(u.hostname) ? u.origin : undefined;
	} catch {
		return undefined;
	}
}

/** Adressene bildet kan ligge på, den mest sannsynlige først. Tom uten bilde-ID. */
export function loddefjordBildeUrler(event: {
	imageId: number | string | null;
	imageMeta?: string;
	url?: string;
}): string[] {
	if (!event.imageId) return [];
	const sti = `/irisimage/${event.imageId}/${event.imageId}.jpg?maxheight=720${event.imageMeta ? '&' + event.imageMeta : ''}`;
	const vert = arrangorVert(event.url);
	return (vert ? [vert, KALENDER] : [KALENDER]).map((v) => v + sti);
}

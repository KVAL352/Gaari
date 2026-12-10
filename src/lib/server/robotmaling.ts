/**
 * Maaling av mistenkt robottrafikk i Umami-videresendingen (`/u/api/send`).
 *
 * Bakgrunn: november viste 8 855 besoekende, men oekningen var nesten bare
 * Chrome paa Windows 10 med engelsk spraak, skjerm 1280x1200 og uten
 * henvisning. Vi vet ikke hvem det er, og dataene for aa finne ut av det
 * fantes ikke i Vercel, fordi funksjonen aldri logget noe.
 *
 * Denne filen avgjoer bare HVA som skal logges. Den endrer ingenting i det som
 * sendes videre til Umami. Ingen IP og ingen full referrer lagres (offentlig
 * repo, og personvernsiden lover det).
 *
 * LIGGER I EGEN FIL MED VILJE: en `+server.ts` taaler bare handler-eksporter.
 */

/** Skjermformatet Umami-skriptet sender som `${bredde}x${hoyde}`. */
export const MISTENKT_SKJERM = '1280x1200';

export type RobotLogglinje = {
	skjerm: string;
	userAgent: string | null;
	sprak: string | null;
	land: string | null;
	utenReferrer: boolean;
	sti: string | null;
};

/**
 * Gir en loggbar linje hvis treffet har det mistenkte skjermformatet, ellers null.
 * Kaster aldri: ugyldig kropp er bare «ikke noe aa logge».
 */
export function robotLogglinje(
	body: string,
	userAgent: string | null,
	land: string | null
): RobotLogglinje | null {
	let payload: unknown;
	try {
		payload = (JSON.parse(body) as { payload?: unknown })?.payload;
	} catch {
		return null;
	}
	if (!payload || typeof payload !== 'object') return null;
	const p = payload as Record<string, unknown>;
	if (p.screen !== MISTENKT_SKJERM) return null;

	let sti: string | null = null;
	if (typeof p.url === 'string') {
		// Bare stien. Sporingsparametre i spoerrestrengen kastes.
		sti = p.url.split('?')[0].split('#')[0].slice(0, 200);
	}
	return {
		skjerm: p.screen,
		userAgent: userAgent ? userAgent.slice(0, 300) : null,
		sprak: typeof p.language === 'string' ? p.language.slice(0, 20) : null,
		land,
		utenReferrer: typeof p.referrer !== 'string' || p.referrer === '',
		sti
	};
}

// Bergen Live disabled — they are a competing event aggregator, not a primary source.
// Most venues covered by dedicated scrapers; remaining gap (Koengen concerts, Statsraaden)
// to be filled by Ticketmaster Discovery API scraper.
// import { scrape as scrapeBergenLive } from './scrapers/bergenlive.js';
import { scrape as scrapeBergenKommune } from './scrapers/bergenkommune.js';
// BarnasNorge disabled — all its venues are covered by dedicated scrapers with better data quality.
// Issues: AI-generated stock images, address-based venue names, complex URL resolution.
// import { scrape as scrapeBarnasNorge } from './scrapers/barnasnorge.js';
import { scrape as scrapeStudentBergen } from './scrapers/studentbergen.js';
import { scrape as scrapeDNT } from './scrapers/dnt.js';
// Eventbrite disabled — unreliable __SERVER_DATA__ extraction, most Bergen events covered by venue scrapers.
// import { scrape as scrapeEventbrite } from './scrapers/eventbrite.js';
import { scrape as scrapeBorealis } from './scrapers/borealis.js';
import { scrape as scrapeTicketCo } from './scrapers/ticketco.js';
import { scrape as scrapeHoopla } from './scrapers/hoopla.js';
// Tikkio: waiting for permission — email sent 2026-02-27
import { scrape as scrapeTikkio } from './scrapers/tikkio.js';
import { scrape as scrapeNordnesSjobad } from './scrapers/nordnessjobad.js';
import { scrape as scrapeRaabrent } from './scrapers/raabrent.js';
import { scrape as scrapeBergenChamber } from './scrapers/bergenchamber.js';
import { scrape as scrapeColonialen } from './scrapers/colonialen.js';
import { scrape as scrapeBergenKjott } from './scrapers/bergenkjott.js';
import { scrape as scrapePaintNSip } from './scrapers/paintnsip.js';
import { scrape as scrapeBergenFilmklubb } from './scrapers/bergenfilmklubb.js';
import { scrape as scrapeCornerteateret } from './scrapers/cornerteateret.js';
import { scrape as scrapeDvrtVest } from './scrapers/dvrtvest.js';
import { scrape as scrapeKunsthall } from './scrapers/kunsthall.js';
import { scrape as scrapeBrettspill } from './scrapers/brettspill.js';
import { scrape as scrapeMediaCity } from './scrapers/mediacity.js';
import { scrape as scrapeForumScene } from './scrapers/forumscene.js';
import { scrape as scrapeUSFVerftet } from './scrapers/usfverftet.js';
import { scrape as scrapeVisningsromUSF } from './scrapers/visningsromusf.js';
import { scrape as scrapeDNS } from './scrapers/dns.js';
import { scrape as scrapeOleBull } from './scrapers/olebull.js';
import { scrape as scrapeGrieghallen } from './scrapers/grieghallen.js';
import { scrape as scrapeKODE } from './scrapers/kode.js';
import { scrape as scrapeLitthus } from './scrapers/litthusbergen.js';
import { scrape as scrapeBergenBibliotek } from './scrapers/bergenbibliotek.js';
import { scrape as scrapeFloyen } from './scrapers/floyen.js';
import { scrape as scrapeBITTeater } from './scrapers/bitteater.js';
import { scrape as scrapeHarmonien } from './scrapers/harmonien.js';
import { scrape as scrapeCarteBlanche } from './scrapers/carteblanche.js';
import { scrape as scrapeOseana } from './scrapers/oseana.js';
import { scrape as scrapeFestspillene } from './scrapers/festspillene.js';
import { scrape as scrapeBergenfest } from './scrapers/bergenfest.js';
import { scrape as scrapeNattjazz } from './scrapers/nattjazz.js';
import { scrape as scrapeBjorgvinBlues } from './scrapers/bjorgvinblues.js';
import { scrape as scrapeBEK } from './scrapers/bek.js';
import { scrape as scrapeBergenFellesverksted } from './scrapers/bergenfellesverksted.js';
import { scrape as scrapeBaerekraftigeLiv } from './scrapers/baerekraftigeliv.js';
import { scrape as scrapeBeyondTheGates } from './scrapers/beyondthegates.js';
import { scrape as scrapeBrann } from './scrapers/brann.js';
import { scrape as scrapeSjoforsvaretsMusikkorps } from './scrapers/sjoforsvaretsmusikkorps.js';
import { scrape as scrapeKulturhusetIBergen } from './scrapers/kulturhusetibergen.js';
import { scrape as scrapeVVV } from './scrapers/vvv.js';
// import { scrape as scrapeBymuseet } from './scrapers/bymuseet.js';
import { scrape as scrapeMuseumVest } from './scrapers/museumvest.js';
import { scrape as scrapeAkvariet } from './scrapers/akvariet.js';
import { scrape as scrapeKvarteret } from './scrapers/kvarteret.js';
import { scrape as scrapeFyllingsdalenTeater } from './scrapers/fyllingsdalenteater.js';
import { scrape as scrapeGGBergen } from './scrapers/ggbergen.js';
import { scrape as scrapeNvlb } from './scrapers/nvlb.js';
import { scrape as scrapeOConnors } from './scrapers/oconnors.js';
import { scrape as scrapeBilletto } from './scrapers/billetto.js';
import { scrape as scrapeSteneMatglede } from './scrapers/stenematglede.js';
import { scrape as scrapeBIFF } from './scrapers/biff.js';
import { scrape as scrapeBergenPride } from './scrapers/bergenpride.js';
import { scrape as scrapeOstre } from './scrapers/ostre.js';
import { scrape as scrapeSwingNSweet } from './scrapers/swingnsweetjazzclub.js';
import { scrape as scrapeBodega } from './scrapers/bodega.js';
import { scrape as scrapeBookibud } from './scrapers/bookibud.js';
import { scrape as scrapeJungelfest } from './scrapers/jungelfest.js';
import { scrape as scrapeLoddefjord } from './scrapers/loddefjord.js';
import { scrape as scrapeGenerasjonsfestivalen } from './scrapers/generasjonsfestivalen.js';
import { scrape as scrapeStudioVertikal } from './scrapers/studiovertikal.js';
import { writeFileSync } from 'fs';
import { randomUUID } from 'crypto';
import { removeExpiredEvents, refreshStaleMultiDateEvents, removeDisabledSourceEvents, loadOptOuts, getOptOutDomains, loadExistingUrls, deleteEventsAndImages } from './lib/utils.js';
import { deduplicate } from './lib/dedup.js';
import { enrichRecurringTitles } from './lib/enrich-titles.js';
import { backfillImageCredits } from './lib/credit-backfill.js';
import { supabase } from './lib/supabase.js';
import { withTimeout, ScraperTimeoutError } from './lib/scraper-timeout.js';
import { settInnhentingsmodus } from './lib/ai-descriptions.js';

interface ScraperResult {
	found: number;
	inserted: number;
	errored: boolean;
	errorMessage?: string;
	durationMs: number;
	skipped: boolean;
	timedOut?: boolean;
}

// Pipeline deadline — stop starting new scrapers after 22 minutes (3 min buffer for dedup + summary)
const PIPELINE_DEADLINE_MS = 22 * 60 * 1000;

// Per-scraper tak. Fristen over sjekkes bare *mellom* scrapere, så uten dette
// kan én treg kilde bruke hele resten av budsjettet. Da rekker ikke løkka
// tilbake til fristsjekken, GitHub dreper jobben på timeout-minutes, og dedup,
// loggingen til scraper_runs, JSON-sammendraget og helsesjekken kjører aldri.
// Utad ser dagen ut som om den aldri skjedde. Fem døgn på rad fra 26. august
// 2026 endte slik. Taket er det som gjør fristen mulig å håndheve.
//
// HVORFOR 6 MINUTTER OG IKKE 3
//
// Foerste utgave sto paa 3 minutter. Det var for stramt for to scrapere som
// gjoer ekte arbeid: bergenbibliotek brukte 432 s og bergenkommune 293 s den
// 25. august. Begge er hentebundne, ikke AI-bundne, og et for lavt tak kutter
// dem hver eneste dag. De rekker aa legge inn det de fant foer kuttet, siden
// innleggingen skjer underveis, men de rapporterer 0 og ville dermed blitt
// klassifisert som oedelagte av scraper-health.
//
// Rommet finnes. Etter at AI-kallet ble tatt ut av innhentingen brukte
// pipelinen 905 s av en frist paa 1320. Taket paa 300 s koster i verste fall
// 240 s mer enn 180 s gjorde, og lander rundt 1145 s. Marginen er fortsatt
// der.
//
// Justert opp igjen fra 5 til 6 minutter etter maaling: bergenbibliotek kom
// gjennom paa 300 s, men bergenkommune ble kuttet der. Den brukte 293 s den
// 25. august og ligger altsaa rett paa grensa, saa den ville slaatt ut som
// oedelagt i scraper-health omtrent annenhver dag. Kjoeringen brukte 1034 s
// av 1320, saa de 60 ekstra sekundene ligger godt innenfor.
const SCRAPER_TIMEOUT_MS = 6 * 60 * 1000;

export const scrapers: Record<string, () => Promise<{ found: number; inserted: number }>> = {
	// --- Fast scrapers first (single page, no detail fetches) ---
	// bergenlive: scrapeBergenLive, // Disabled — competing aggregator, see import comment above
	// barnasnorge: scrapeBarnasNorge, // Disabled — see import comment above
	borealis: scrapeBorealis,
	hoopla: scrapeHoopla,
	tikkio: scrapeTikkio,
	nordnessjobad: scrapeNordnesSjobad,
	raabrent: scrapeRaabrent,
	colonialen: scrapeColonialen,
	paintnsip: scrapePaintNSip,
	bergenfilmklubb: scrapeBergenFilmklubb,
	cornerteateret: scrapeCornerteateret,
	kunsthall: scrapeKunsthall,
	brettspill: scrapeBrettspill,
	// PAUSET 2026-08-24 etter beslutning fra eieren. medieklyngen.no lister
	// arrangementer over hele landet og i utlandet, men scraperen antok at alt
	// var i Bergen: 6 av 10 rader lå i Tromsø, Oslo og Amsterdam, alle med
	// bydel «Sentrum». Adressefeltet fikk også med seg Cloudflares
	// e-postskjuling («[email protected]») på alle ti.
	//
	// Bevisst IKKE lagt i DISABLED_SOURCES — den ville slettet alle ti, også de
	// fire som faktisk er i Bergen. De blir stående til vi har sett på dem.
	// mediacity: scrapeMediaCity,
	forumscene: scrapeForumScene,
	dns: scrapeDNS,
	olebull: scrapeOleBull,
	grieghallen: scrapeGrieghallen,
	kode: scrapeKODE,
	bergenbibliotek: scrapeBergenBibliotek,
	bitteater: scrapeBITTeater,
	harmonien: scrapeHarmonien,
	carteblanche: scrapeCarteBlanche,
	// Oseana ligger i Os, ikke i Bergen. Aapnet igjen 1. september 2026 etter
	// eierens beslutning: tunnelen gjoer reisen rundt 25 minutter, og de tok
	// selv kontakt. Bydel blir «Os», ikke en Bergen-bydel.
	//
	// Treg med vilje: robots.txt ber om `Crawl-delay: 10`, saa scraperen venter
	// ti sekunder mellom detaljsider. Den hoerer derfor hjemme sent i loepet.
	oseana: scrapeOseana,
	festspillene: scrapeFestspillene,
	bergenfest: scrapeBergenfest,
	nattjazz: scrapeNattjazz,
	bjorgvinblues: scrapeBjorgvinBlues,
	swingnsweetjazzclub: scrapeSwingNSweet,
	studiovertikal: scrapeStudioVertikal,
	bek: scrapeBEK,
	bergenfellesverksted: scrapeBergenFellesverksted,
	baerekraftigeliv: scrapeBaerekraftigeLiv,
	beyondthegates: scrapeBeyondTheGates,
	brann: scrapeBrann,
	sjoforsvaretsmusikkorps: scrapeSjoforsvaretsMusikkorps,
	kulturhusetibergen: scrapeKulturhusetIBergen,
	vvv: scrapeVVV,
	kvarteret: scrapeKvarteret,
	fyllingsdalenteater: scrapeFyllingsdalenTeater,
	ggbergen: scrapeGGBergen,
	nvlb: scrapeNvlb,
	billetto: scrapeBilletto,
	stenematglede: scrapeSteneMatglede,
	biff: scrapeBIFF,
	bergenpride: scrapeBergenPride, // PAUSET under festivalen via tidlig-retur i bergenpride.ts (se der). Beholdes i map så kildetellingen forblir 58.
	bodega: scrapeBodega,
	bookibud: scrapeBookibud,
	jungelfest: scrapeJungelfest,
	loddefjord: scrapeLoddefjord,
	generasjonsfestivalen: scrapeGenerasjonsfestivalen,
	// --- Medium scrapers (detail-page fetches or pagination) ---
	ostre: scrapeOstre,
	bergenkjott: scrapeBergenKjott,
	bergenchamber: scrapeBergenChamber,
	usfverftet: scrapeUSFVerftet,
	visningsromusf: scrapeVisningsromUSF,
	floyen: scrapeFloyen,
	oconnors: scrapeOConnors,
	litthusbergen: scrapeLitthus,
	// AV 2026-10-20: Bymuseet ba 14. okt om ikke å ligge på gaari.no før en eventuell prat i 2027.
	// Står også i DISABLED_SOURCES, så rader som dukker opp likevel slettes.
	// bymuseet: scrapeBymuseet,
	museumvest: scrapeMuseumVest,
	akvariet: scrapeAkvariet,
	dnt: scrapeDNT,
	studentbergen: scrapeStudentBergen,
	// eventbrite: scrapeEventbrite, // Disabled — see import comment above
	// --- Slow scrapers (multi-page + detail fetches) ---
	ticketco: scrapeTicketCo,
	bergenkommune: scrapeBergenKommune,
	dvrtvest: scrapeDvrtVest,
};

// Collection slugs for IndexNow — these pages change content every scraper run
const COLLECTION_SLUGS_NO = [
	'denne-helgen', 'i-kveld', 'gratis', 'familiehelg', 'konserter',
	'studentkveld', 'i-dag', 'regndagsguide', 'sentrum', 'voksen', 'for-ungdom',
	'17-mai', 'julemarked', 'paske', 'sankthans', 'nyttarsaften',
	'vinterferie', 'hostferie',
	'festspillene', 'bergenfest', 'beyond-the-gates', 'nattjazz',
	'bergen-pride', 'biff', 'borealis'
];
const COLLECTION_SLUGS_EN = [
	'this-weekend', 'today-in-bergen', 'free-things-to-do-bergen',
	'17th-of-may-bergen', 'christmas-bergen', 'easter-bergen',
	'midsummer-bergen', 'new-years-eve-bergen', 'winter-break-bergen',
	'bergen-international-festival', 'bergenfest-bergen',
	'beyond-the-gates-bergen', 'nattjazz-bergen',
	'bergen-pride-festival', 'biff-bergen', 'borealis-bergen'
];

async function pingIndexNow(since: number, expiredSlugs: string[] = []): Promise<number> {
	const key = process.env.INDEXNOW_KEY;
	if (!key) return 0;

	try {
		const sinceIso = new Date(since).toISOString();
		const { data, error } = await supabase
			.from('events')
			.select('slug')
			.gte('created_at', sinceIso)
			.eq('status', 'approved');

		// New event detail URLs
		const eventUrls = (data && !error)
			? data.flatMap((e: { slug: string }) => [
				`https://gaari.no/no/events/${e.slug}`,
				`https://gaari.no/en/events/${e.slug}`
			])
			: [];

		// Expired event URLs (tell Bing these are gone → reduces crawl errors)
		const expiredUrls = expiredSlugs.flatMap(slug => [
			`https://gaari.no/no/events/${slug}`,
			`https://gaari.no/en/events/${slug}`
		]);

		// Homepage + collection pages (content changes every run)
		const pageUrls = [
			'https://gaari.no/no/',
			'https://gaari.no/en/',
			...COLLECTION_SLUGS_NO.map(s => `https://gaari.no/no/${s}`),
			...COLLECTION_SLUGS_EN.map(s => `https://gaari.no/en/${s}`)
		];

		const urlList = [...eventUrls, ...expiredUrls, ...pageUrls];
		if (urlList.length === 0) return 0;

		const res = await fetch('https://api.indexnow.org/indexnow', {
			method: 'POST',
			headers: { 'Content-Type': 'application/json; charset=utf-8' },
			body: JSON.stringify({
				host: 'gaari.no',
				key,
				keyLocation: `https://gaari.no/${key}.txt`,
				urlList
			})
		});

		console.log(`IndexNow: submitted ${urlList.length} URLs (${eventUrls.length / 2} new + ${expiredUrls.length / 2} expired + ${pageUrls.length} pages) → HTTP ${res.status}`);
		return urlList.length;
	} catch (err: any) {
		console.warn(`IndexNow ping failed: ${err.message}`);
		return 0;
	}
}

async function main() {
	const startTime = Date.now();
	const args = process.argv.slice(2);
	const selected = args.length > 0 ? args : Object.keys(scrapers);

	// Innhentingen skriver maltekst og lar descriptions.yml ta teksten en time
	// senere. Se settInnhentingsmodus for hvorfor. Settes her, ikke i
	// scrape.yml, slik at det gjelder ogsaa naar skriptet kjoeres for haand.
	settInnhentingsmodus(true);

	console.log('=== Gåri Event Scraper ===');
	console.log('Beskrivelser: maltekst nå, berikelse i descriptions.yml');
	console.log(`${new Date().toISOString()}\n`);

	// Step 1: Remove expired events + refresh stale multi-date events
	let expired = 0;
	let expiredSlugs: string[] = [];
	let staleRefreshed = 0;
	try {
		console.log('--- Cleaning expired events ---');
		const result = await removeExpiredEvents();
		expired = result.deleted;
		expiredSlugs = result.slugs;
		console.log(`Removed ${expired} expired events`);

		staleRefreshed = await refreshStaleMultiDateEvents();
		if (staleRefreshed > 0) console.log(`Refreshed ${staleRefreshed} multi-date events with stale start dates`);

		const disabledRemoved = await removeDisabledSourceEvents();
		if (disabledRemoved > 0) console.log(`Removed ${disabledRemoved} events from disabled sources`);
		console.log();
	} catch (err: any) {
		console.error(`Failed to remove expired events: ${err.message}`);
		console.log('Continuing with scrapers...\n');
	}

	// Step 1b: Load opt-outs and remove existing events from opted-out domains
	let optOutRemoved = 0;
	try {
		console.log('--- Loading opt-outs ---');
		await loadOptOuts();

		// Reuse loaded domains (no duplicate query)
		const domains = getOptOutDomains();
		for (const domain of domains) {
			const escapedDomain = domain.replace(/%/g, '\\%').replace(/_/g, '\\_');
			const { data: matching } = await supabase
				.from('events')
				.select('id, source_url, image_url')
				.ilike('source_url', `%${escapedDomain}%`);
			if (matching && matching.length > 0) {
				// Via deleteEventsAndImages, ikke rett paa .delete(). Har arrangoeren
				// bedt om aa bli fjernet, skal bildet deres ogsaa vaere borte, ikke
				// bli liggende i boetta uten en rad som peker paa det.
				const { deleted } = await deleteEventsAndImages(matching);
				optOutRemoved += deleted;
			}
		}
		if (optOutRemoved > 0) console.log(`Removed ${optOutRemoved} events from opted-out domains`);
	} catch (err: any) {
		console.error(`Failed to process opt-outs: ${err.message}`);
		console.log('Continuing with scrapers...\n');
	}
	console.log();

	// Step 1c: Load existing source_urls into memory (eliminates per-event DB queries)
	try {
		console.log('--- Loading existing URLs ---');
		await loadExistingUrls();
		console.log();
	} catch (err: any) {
		console.warn(`Failed to load URL cache: ${err.message} — falling back to per-event queries\n`);
	}

	// Step 2: Run scrapers
	console.log(`--- Running scrapers: ${selected.join(', ')} ---\n`);
	const results: Record<string, ScraperResult> = {};
	let deadlineReached = false;

	for (const name of selected) {
		// Check deadline before starting each scraper
		if (Date.now() - startTime > PIPELINE_DEADLINE_MS) {
			console.warn(`\nPipeline deadline reached (${Math.round(PIPELINE_DEADLINE_MS / 60000)}min) — skipping remaining scrapers`);
			deadlineReached = true;
			break;
		}

		const scraper = scrapers[name];
		if (!scraper) {
			console.error(`Unknown scraper: ${name}`);
			console.error(`Available: ${Object.keys(scrapers).join(', ')}`);
			continue;
		}

		const scraperStart = Date.now();
		// Aldri mer enn det som er igjen av fristen: sent i kjøringen er et fast
		// tremminutterstak i seg selv nok til å sprenge budsjettet.
		const budget = Math.min(SCRAPER_TIMEOUT_MS, PIPELINE_DEADLINE_MS - (scraperStart - startTime));
		try {
			const { found, inserted } = await withTimeout(scraper(), budget, name);
			results[name] = { found, inserted, errored: false, durationMs: Date.now() - scraperStart, skipped: false };
		} catch (err: any) {
			const timedOut = err instanceof ScraperTimeoutError;
			console.error(`\n[${name}] ${timedOut ? 'Tidsavbrudd' : 'Failed'}: ${err.message}`);
			results[name] = {
				found: 0, inserted: 0, errored: true, timedOut,
				errorMessage: (err.message || String(err)).slice(0, 500),
				durationMs: Date.now() - scraperStart, skipped: false
			};
		}
	}

	// Mark scrapers that were skipped due to deadline
	if (deadlineReached) {
		for (const name of selected) {
			if (!results[name] && scrapers[name]) {
				results[name] = { found: 0, inserted: 0, errored: false, durationMs: 0, skipped: true };
			}
		}
	}

	// Record per-scraper results to scraper_runs table
	const runId = randomUUID();
	try {
		const rows = Object.entries(results).map(([name, r]) => ({
			run_id: runId,
			scraper_name: name,
			found: r.found,
			inserted: r.inserted,
			errored: r.errored,
			error_message: r.errorMessage || null,
			duration_ms: r.durationMs,
			skipped: r.skipped,
		}));
		const { error } = await supabase.from('scraper_runs').insert(rows);
		if (error) console.error(`Failed to record scraper runs: ${error.message}`);
		else console.log(`\nRecorded ${rows.length} scraper results to scraper_runs`);
	} catch (err: any) {
		console.error(`Failed to record scraper runs: ${err.message}`);
	}

	// Clean scraper_runs older than 90 days
	try {
		const cutoff = new Date();
		cutoff.setDate(cutoff.getDate() - 90);
		await supabase.from('scraper_runs').delete().lt('run_at', cutoff.toISOString());
	} catch { /* non-critical */ }

	// Step 3: Deduplicate across sources
	let dupsRemoved = 0;
	try {
		console.log('\n--- Deduplicating ---');
		dupsRemoved = await deduplicate();
		console.log(`Removed ${dupsRemoved} duplicate events\n`);
	} catch (err: any) {
		console.error(`Deduplication failed: ${err.message}\n`);
	}

	// Step 3b: Enrich titles for recurring events (append day-of-week + date for SEO/uniqueness)
	let titlesEnriched = 0;
	try {
		console.log('\n--- Enriching recurring titles ---');
		const r = await enrichRecurringTitles();
		titlesEnriched = r.updated;
		console.log(`Scanned ${r.scanned} events, ${r.groups} recurring groups, updated ${r.updated} titles\n`);
	} catch (err: any) {
		console.error(`Title enrichment failed: ${err.message}\n`);
	}

	// Step 3c: Backfill image_credit for events that have an image but no credit yet.
	// Capped at 60 events/run (~90s) so pipeline stays well under deadline. Bulk
	// backfill of historical events is run separately via `npx tsx scripts/lib/credit-backfill.ts`.
	let creditsBackfilled = 0;
	try {
		console.log('\n--- Backfilling image credits ---');
		const r = await backfillImageCredits({ limit: 60 });
		creditsBackfilled = r.updated;
	} catch (err: any) {
		console.error(`Credit backfill failed: ${err.message}\n`);
	}

	// Step 4: IndexNow ping for updated pages (events + collections + homepage)
	let indexNowSubmitted = 0;
	const activeResults = Object.fromEntries(Object.entries(results).filter(([, r]) => !r.skipped));
	const insertedCount = Object.values(activeResults).reduce((sum, r) => sum + r.inserted, 0);
	{
		console.log('--- Pinging IndexNow ---');
		indexNowSubmitted = await pingIndexNow(startTime, expiredSlugs);
	}

	// Summary
	console.log('=== Summary ===');
	for (const [name, result] of Object.entries(results)) {
		if (result.skipped) {
			console.log(`  ${name}: skipped (deadline)`);
		} else if (result.timedOut) {
			console.log(`  ${name}: TIDSAVBRUDD etter ${Math.round(result.durationMs / 1000)}s — forlatt`);
		} else if (result.errored) {
			console.log(`  ${name}: ERROR — ${result.errorMessage?.slice(0, 80)}`);
		} else {
			console.log(`  ${name}: found ${result.found}, inserted ${result.inserted} new (${result.durationMs}ms)`);
		}
	}

	const totalFound = Object.values(activeResults).reduce((sum, r) => sum + r.found, 0);
	const totalInserted = Object.values(activeResults).reduce((sum, r) => sum + r.inserted, 0);
	console.log(`\nTotal new events: ${totalInserted}`);
	console.log(`Expired removed: ${expired}`);
	if (staleRefreshed > 0) console.log(`Stale multi-date refreshed: ${staleRefreshed}`);
	console.log(`Duplicates removed: ${dupsRemoved}`);
	console.log(`Pipeline time: ${Math.round((Date.now() - startTime) / 1000)}s`);

	// Structured JSON summary for GitHub Actions
	const failedScrapers = Object.entries(activeResults)
		.filter(([, r]) => r.found === 0 && r.inserted === 0)
		.map(([name]) => name);
	const erroredScrapers = Object.entries(activeResults)
		.filter(([, r]) => r.errored)
		.map(([name]) => name);
	const skippedScrapers = Object.entries(results)
		.filter(([, r]) => r.skipped)
		.map(([name]) => name);
	const durationSeconds = Math.round((Date.now() - startTime) / 1000);

	const summary = {
		runId,
		scrapersRun: Object.keys(activeResults).length,
		totalFound,
		totalInserted,
		failedScrapers,
		erroredScrapers,
		skippedScrapers,
		failedCount: failedScrapers.length,
		expiredRemoved: expired,
		staleRefreshed,
		optOutRemoved,
		duplicatesRemoved: dupsRemoved,
		indexNowSubmitted,
		durationSeconds,
		perScraper: Object.fromEntries(
			Object.entries(results).map(([name, r]) => [name, {
				found: r.found, inserted: r.inserted, errored: r.errored, skipped: r.skipped, durationMs: r.durationMs
			}])
		)
	};

	console.log('\n' + JSON.stringify(summary));

	const summaryFile = process.env.SUMMARY_FILE;
	if (summaryFile) {
		writeFileSync(summaryFile, JSON.stringify(summary, null, 2));
		console.log(`Summary written to ${summaryFile}`);
	}

	// Health check: if nothing was inserted and many scrapers failed, something is very wrong
	if (totalInserted === 0 && failedScrapers.length > 5) {
		console.error('\nCRITICAL: No events inserted and multiple scrapers failed');
		process.exit(1);
	}
}

import { fileURLToPath } from 'node:url';
if (process.argv[1] === fileURLToPath(import.meta.url)) {
	// Eksplisitt avslutning: en scraper som fikk tidsavbrudd kjører videre i
	// bakgrunnen, og et utestående nettverkskall holder hendelsesløkka i live.
	// Uten dette ville jobben stå og se ferdig ut helt til GitHub drepte den —
	// nøyaktig den feilen taket over skal fjerne. Alt som skriver til basen er
	// ventet på før dette punktet, og de siste stegene er synkrone.
	main()
		.then(() => process.exit(0))
		.catch((err) => {
			console.error(err);
			process.exit(1);
		});
}

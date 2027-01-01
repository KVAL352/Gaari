import { makeSlug, eventExists, insertEvent, updateEventImage, verifyHotlinkable, bergenOffset, delay } from '../lib/utils.js';
import { loddefjordBildeUrler } from '../lib/loddefjord-bilde.js';
import { generateDescription } from '../lib/ai-descriptions.js';
import { mapCategory } from '../lib/categories.js';

const SOURCE = 'loddefjord';
const ITEMS_URL_BASE = 'https://hvaskjeriloddefjord.no/wwdok/37199-0.html?type=items';

// All sub-areas belong to Laksevåg bydel
const BYDEL = 'Laksevåg';

// Skip non-public events
const SKIP_KEYWORDS = [
	'barnehage', 'barnehagebarn', 'sfo', 'skoleklasse', 'skolebesøk', 'kun for medlemmer'
];

function guessCategory(event: LoddefjordEvent): string {
	const text = `${event.title} ${event.activityNames || ''} ${event.description || ''}`.toLowerCase();

	// Try mapCategory first
	const mapped = mapCategory(text);
	if (mapped !== 'culture') return mapped;

	// Target-group based
	if (event.targetNames?.some((t: string) => /barn|familie/i.test(t))) {
		// Only if the activity also looks family-oriented
		if (/lek|aktivitet|barneteater|eventyr|åpen barnehage|junior/i.test(text)) return 'family';
	}

	// Activity-based
	if (/trening|fottur|tur\b|yoga|dans|seniordans|linedans|utetrening/i.test(text)) return 'sports';
	if (/kurs|workshop|verksted|datahjelp|språktrening|håndarbeid/i.test(text)) return 'workshop';
	// Babysang er ikke en konsert. Den fanges av /sang/ under, og laa derfor
	// som music paa 15 rader, med malbeskrivelsen «Babysang — Konsert paa
	// Loddefjord menighetshus». Sjekken maa staa FOER musikkregelen.
	if (/babysang|babyrytmikk/i.test(text)) return 'family';

	// Koroevelse er en oevelse man deltar paa, ikke en forestilling man ser.
	// «kor» under traff den og gjorde fire rader til konserter.
	if (/(kor|band|orkester)\s*[-\s]?(oevelse|øvelse|trening)|øvelse for kor/i.test(text)) return 'workshop';

	if (/konsert|musikk|kor|sang/i.test(text)) return 'music';
	if (/teater|forestilling/i.test(text)) return 'theatre';
	if (/quiz|fest|lansering/i.test(text)) return 'nightlife';
	if (/mat|kafé|kafe|nabolagskafé/i.test(text)) return 'food';
	if (/festival/i.test(text)) return 'festival';
	if (/spill|gaming|brettspill/i.test(text)) return 'culture';

	return 'culture';
}

function guessAgeGroup(event: LoddefjordEvent): string {
	const targets = (event.targetNames || []).map((t: string) => t.toLowerCase());
	if (targets.includes('barn') || targets.includes('familie')) return 'family';
	if (targets.includes('ungdom')) return 'all';
	return 'all';
}

interface LoddefjordEvent {
	id: number;
	title: string;
	startDate: string;        // "2026-04-13"
	endDate: string | null;
	startTime: string;        // "09:00"
	endTime: string;          // "14:30"
	location: string;
	organizer: string;
	organizerId: number;
	organizerTypeId: number;
	organizerUrlText: string;
	regionId: number;
	regionName: string;
	typeId: number;
	typeName: string;         // "Gratis", "Betalt medlemskap", "Billettsalg"
	targetIds: number[];
	targetNames: string[];
	activityId: number;
	activityNames: string;
	imageId: number | null;
	imageMeta: string;
	urlText: string;          // "13042026-olsvik-apen-barnehage"
	url: string;
	description: string;
	details: string;
}

function fmtDate(d: Date): string {
	const dd = String(d.getDate()).padStart(2, '0');
	const mm = String(d.getMonth() + 1).padStart(2, '0');
	return `${dd}.${mm}.${d.getFullYear()}`;
}

export async function scrape(): Promise<{ found: number; inserted: number }> {
	console.log(`\n[${SOURCE}] Fetching Hva skjer i Loddefjord events...`);

	const from = new Date();
	const to = new Date();
	to.setMonth(to.getMonth() + 12);
	const url = `${ITEMS_URL_BASE}&datefrom=${fmtDate(from)}&dateto=${fmtDate(to)}`;

	let events: LoddefjordEvent[];
	try {
		const res = await fetch(url, {
			headers: { 'User-Agent': 'Gaari-Bergen-Events/1.0 (gaari.bergen@proton.me)' },
		});
		if (!res.ok) {
			console.error(`[${SOURCE}] Failed to fetch items (HTTP ${res.status})`);
			return { found: 0, inserted: 0 };
		}
		events = (await res.json()) as LoddefjordEvent[];
	} catch (err) {
		console.error(`[${SOURCE}] Fetch error:`, err instanceof Error ? err.message : err);
		return { found: 0, inserted: 0 };
	}

	console.log(`[${SOURCE}] ${events.length} events found in JSON`);

	let found = 0;
	let inserted = 0;
	const seen = new Set<string>();
	const sjekket = new Set<string>();

	for (const event of events) {
		if (!event.title || !event.startDate || !event.startTime) continue;

		// Dedupe by event id within this run
		const key = `${event.id}-${event.startDate}`;
		if (seen.has(key)) continue;
		seen.add(key);

		// Skip non-public
		const titleLower = event.title.toLowerCase();
		if (SKIP_KEYWORDS.some(kw => titleLower.includes(kw))) {
			console.log(`  [skip] ${event.title} (non-public)`);
			continue;
		}

		// Skip past events
		const dateStart = new Date(`${event.startDate}T${event.startTime}:00${bergenOffset(event.startDate)}`);
		if (isNaN(dateStart.getTime()) || dateStart.getTime() < Date.now() - 86400000) continue;

		// hvaskjeriloddefjord.no uses JS-based navigation (updateContent(...)) and has
		// no real per-event URL — `/{urlText}` returns 404. Fragment keeps source_url
		// unique for dedup while still resolving to the working homepage when followed.
		const sourceUrl = `https://hvaskjeriloddefjord.no/#${event.urlText}`;
		const ticketUrl = event.url?.trim() || 'https://hvaskjeriloddefjord.no/';

		found++;

		// Bildet kan ligge hos arrangøren eller på kalenderen, se loddefjord-bilde.ts.
		// Svarer ingen, går den første videre og blir droppet (og logget) av sperren.
		const bildeUrler = loddefjordBildeUrler(event);
		let imageUrl: string | undefined = bildeUrler[0];
		for (const url of bildeUrler) {
			// Svaret mellomlagres per adresse, så pausen trengs bare første gang.
			if (!sjekket.has(url)) {
				sjekket.add(url);
				await delay(1000);
			}
			if (await verifyHotlinkable(url)) {
				imageUrl = url;
				break;
			}
		}

		if (await eventExists(sourceUrl)) {
			// Fyller bare rader som mangler bilde, og går gjennom samme sperrer.
			if (imageUrl) await updateEventImage(sourceUrl, imageUrl);
			continue;
		}

		const category = guessCategory(event);
		const price = event.typeName === 'Gratis' ? 'Gratis'
			: event.typeName === 'Billettsalg' ? 'Se billettside'
			: event.typeName || '';

		// Build date_end if endTime exists
		let dateEnd: string | undefined;
		if (event.endTime) {
			const endDate = event.endDate || event.startDate;
			dateEnd = new Date(`${endDate}T${event.endTime}:00${bergenOffset(endDate)}`).toISOString();
		}

		const aiDesc = await generateDescription({
			title: event.title,
			venue: event.location,
			category,
			date: dateStart.toISOString(),
			price,
		});

		const success = await insertEvent({
			slug: makeSlug(event.title, event.startDate),
			title_no: event.title,
			description_no: aiDesc.no,
			description_en: aiDesc.en,
			title_en: aiDesc.title_en,
			category,
			date_start: dateStart.toISOString(),
			date_end: dateEnd,
			venue_name: event.location,
			address: event.location,
			bydel: BYDEL,
			price,
			ticket_url: ticketUrl,
			source: SOURCE,
			source_url: sourceUrl,
			image_url: imageUrl,
			age_group: guessAgeGroup(event),
			language: 'no',
			status: 'approved',
		});

		if (success) {
			console.log(`  + ${event.title} @ ${event.location} (${category})`);
			inserted++;
		}
	}

	return { found, inserted };
}
